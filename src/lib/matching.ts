import { ITEM_CATEGORIES, type ItemCategory, type ItemReport, type ItemReportType, type ReportFormInput } from './types';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'near', 'left',
  'found', 'lost', 'item', 'very', 'some', 'into', 'over', 'about', 'there',
  'was', 'were', 'had', 'has', 'are', 'its', 'one', 'two', 'small', 'large',
]);

export function generateReportCode(type: ItemReportType, randomSeed?: number): string {
  const prefix = type === 'lost' ? 'FND-L' : 'FND-F';
  const num =
    typeof randomSeed === 'number'
      ? Math.abs(Math.floor(randomSeed)) % 900000 + 100000
      : Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}

export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Allow bundled generated assets under /src/assets/images/
  if (/^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed)) {
    return trimmed;
  }

  // Allow safe uploaded image data URIs (capped at ~2.8MB base64)
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 3_800_000
  ) {
    return trimmed;
  }

  // Allow https:// URLs only (block javascript:, http:, svg, etc.)
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

export function computeJaccardOverlap(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface CandidateRankResult {
  candidate: ItemReport;
  preScore: number;
  categoryMatch: boolean;
  locationOverlap: number;
  textOverlap: number;
  timeDeltaHours: number | null;
}

/**
 * Deterministic pre-ranking used to select top opposite-type candidates
 * before invoking server-side Gemini multimodal comparison.
 */
export function rankCandidatesForMatching(
  source: Pick<
    ItemReport,
    'type' | 'itemName' | 'category' | 'description' | 'location' | 'eventDate' | 'distinguishingFeatures'
  >,
  pool: ItemReport[],
  limit = 5,
): CandidateRankResult[] {
  const oppositeType: ItemReportType = source.type === 'lost' ? 'found' : 'lost';
  const sourceTextTokens = tokenizeText(
    `${source.itemName} ${source.description} ${source.distinguishingFeatures ?? ''}`,
  );
  const sourceLocationTokens = tokenizeText(source.location);
  const sourceTime = Date.parse(source.eventDate);

  const scored: CandidateRankResult[] = [];

  for (const candidate of pool) {
    if (candidate.type !== oppositeType) continue;
    if (candidate.investigationStatus === 'recovered' || candidate.investigationStatus === 'closed') {
      continue;
    }

    const categoryMatch = candidate.category === source.category;
    const candTextTokens = tokenizeText(
      `${candidate.itemName} ${candidate.description} ${candidate.distinguishingFeatures ?? ''}`,
    );
    const candLocTokens = tokenizeText(candidate.location);

    const textOverlap = computeJaccardOverlap(sourceTextTokens, candTextTokens);
    const locationOverlap = computeJaccardOverlap(sourceLocationTokens, candLocTokens);

    let timeScore = 0.4;
    let timeDeltaHours: number | null = null;
    const candTime = Date.parse(candidate.eventDate);
    if (!Number.isNaN(sourceTime) && !Number.isNaN(candTime)) {
      timeDeltaHours = Math.abs(candTime - sourceTime) / (1000 * 60 * 60);
      if (timeDeltaHours <= 24) timeScore = 1;
      else if (timeDeltaHours <= 72) timeScore = 0.8;
      else if (timeDeltaHours <= 168) timeScore = 0.55;
      else timeScore = 0.2;
    }

    const preScore = Math.round(
      (categoryMatch ? 35 : 5) +
        textOverlap * 35 +
        locationOverlap * 20 +
        timeScore * 10,
    );

    scored.push({
      candidate,
      preScore: Math.min(99, Math.max(1, preScore)),
      categoryMatch,
      locationOverlap,
      textOverlap,
      timeDeltaHours,
    });
  }

  return scored.sort((a, b) => b.preScore - a.preScore).slice(0, limit);
}

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateReportStep(
  step: 1 | 2 | 3,
  input: Partial<ReportFormInput>,
): StepValidationResult {
  const errors: Record<string, string> = {};

  if (step === 1) {
    const name = (input.itemName ?? '').trim();
    const desc = (input.description ?? '').trim();
    if (name.length < 3) {
      errors.itemName = 'Enter an item name (at least 3 characters).';
    }
    if (!input.category || !ITEM_CATEGORIES.includes(input.category as ItemCategory)) {
      errors.category = 'Select a valid category.';
    }
    if (desc.length < 12) {
      errors.description = 'Provide at least 12 characters describing the item.';
    }
  } else if (step === 2) {
    if (input.imageUrl && !sanitizeImageUrl(input.imageUrl)) {
      errors.imageUrl = 'Upload a valid JPG, PNG, or WebP photo (or pick a reference image).';
    }
    if (input.type === 'found' && !(input.conditionOrStatus ?? '').trim()) {
      errors.conditionOrStatus = 'Select the current condition of the found item.';
    }
  } else if (step === 3) {
    if ((input.location ?? '').trim().length < 3) {
      errors.location = 'Specify the location where the item was last seen or found.';
    }
    if (!(input.eventDate ?? '').trim()) {
      errors.eventDate = 'Select the date and approximate time.';
    }
    const email = (input.reporterEmail ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.reporterEmail = 'Enter a valid email address for match alerts.';
    }
    if ((input.reporterName ?? '').trim().length < 2) {
      errors.reporterName = 'Enter your full name.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterItems(
  items: ItemReport[],
  filters: {
    type?: 'all' | ItemReportType;
    category?: 'All' | ItemCategory;
    query?: string;
    status?: 'all' | ItemReport['investigationStatus'];
  },
): ItemReport[] {
  const q = (filters.query ?? '').trim().toLowerCase();

  return items.filter((item) => {
    if (filters.type && filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (filters.category && filters.category !== 'All' && item.category !== filters.category) {
      return false;
    }
    if (filters.status && filters.status !== 'all' && item.investigationStatus !== filters.status) {
      return false;
    }
    if (q) {
      const haystack = [
        item.itemName,
        item.description,
        item.location,
        item.category,
        item.reportCode,
        item.distinguishingFeatures ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function formatRelativeDate(dateStr: string): string {
  const timestamp = Date.parse(dateStr);
  if (Number.isNaN(timestamp)) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
