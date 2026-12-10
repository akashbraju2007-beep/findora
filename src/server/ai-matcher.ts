import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { ItemReport } from '../lib/types.ts';

const IMAGES_BASE_DIR = path.resolve(process.cwd(), 'src/assets/images');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY']?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function loadImagePart(
  imageUrl: string | null | undefined,
): { inlineData: { mimeType: string; data: string } } | null {
  if (!imageUrl) return null;

  // Handle uploaded base64 data URI
  const dataUriMatch = imageUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([a-zA-Z0-9+/=]+)$/i);
  if (dataUriMatch) {
    const mimeType = dataUriMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : dataUriMatch[1].toLowerCase();
    return {
      inlineData: {
        mimeType,
        data: dataUriMatch[2],
      },
    };
  }

  // Handle local generated image strictly confined inside src/assets/images/
  if (imageUrl.startsWith('/src/assets/images/')) {
    const fileName = imageUrl.slice('/src/assets/images/'.length);
    const resolved = path.resolve(IMAGES_BASE_DIR, fileName);
    if (!resolved.startsWith(IMAGES_BASE_DIR + path.sep)) {
      return null;
    }
    if (!fs.existsSync(resolved)) return null;
    const ext = path.extname(resolved).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const data = fs.readFileSync(resolved).toString('base64');
    return {
      inlineData: {
        mimeType,
        data,
      },
    };
  }

  return null;
}

export interface GeminiMatchEvaluation {
  candidateId: number;
  confidenceScore: number;
  visualScore: number;
  locationScore: number;
  descriptionScore: number;
  reasoning: string;
  matchedSignals: string[];
}

export async function runGeminiMatching(
  sourceItem: ItemReport,
  candidates: ItemReport[],
): Promise<GeminiMatchEvaluation[]> {
  if (candidates.length === 0) return [];

  const ai = getGeminiClient();

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  parts.push({
    text: [
      'You are FINDORA, a forensic Lost & Found AI investigation engine.',
      'Compare the SOURCE report against each CANDIDATE report below using both visual evidence (when images are attached) and structured metadata (item name, category, description, distinguishing characteristics, location proximity, and event timestamps).',
      'Return ONLY candidates with a realistic match confidenceScore >= 40 (0-100 scale). Be calibrated and forensic: only assign 80-98 when category, visual/material features, distinguishing marks, and location/timeframe strongly align.',
      '',
      `=== SOURCE REPORT (${sourceItem.type.toUpperCase()}) ===`,
      `Report Code: ${sourceItem.reportCode}`,
      `Name: ${sourceItem.itemName}`,
      `Category: ${sourceItem.category}`,
      `Location: ${sourceItem.location}`,
      `Date/Time: ${sourceItem.eventDate}`,
      `Description: ${sourceItem.description}`,
      `Distinguishing Features: ${sourceItem.distinguishingFeatures || 'None specified'}`,
      `Condition/Notes: ${sourceItem.conditionOrStatus || 'None'} | ${sourceItem.additionalInfo || 'None'}`,
    ].join('\n'),
  });

  const sourceImg = loadImagePart(sourceItem.imageUrl);
  if (sourceImg) {
    parts.push({ text: 'Image of SOURCE item:' });
    parts.push(sourceImg);
  }

  for (const cand of candidates) {
    parts.push({
      text: [
        '',
        `=== CANDIDATE ID ${cand.id} (${cand.type.toUpperCase()}) ===`,
        `Report Code: ${cand.reportCode}`,
        `Name: ${cand.itemName}`,
        `Category: ${cand.category}`,
        `Location: ${cand.location}`,
        `Date/Time: ${cand.eventDate}`,
        `Description: ${cand.description}`,
        `Distinguishing Features: ${cand.distinguishingFeatures || 'None specified'}`,
        `Condition/Notes: ${cand.conditionOrStatus || 'None'} | ${cand.additionalInfo || 'None'}`,
      ].join('\n'),
    });
    const candImg = loadImagePart(cand.imageUrl);
    if (candImg) {
      parts.push({ text: `Image of CANDIDATE ID ${cand.id}:` });
      parts.push(candImg);
    }
  }

  let response;
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                candidateId: { type: Type.INTEGER },
                confidenceScore: { type: Type.INTEGER },
                visualScore: { type: Type.INTEGER },
                locationScore: { type: Type.INTEGER },
                descriptionScore: { type: Type.INTEGER },
                reasoning: { type: Type.STRING },
                matchedSignals: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'candidateId',
                'confidenceScore',
                'visualScore',
                'locationScore',
                'descriptionScore',
                'reasoning',
                'matchedSignals',
              ],
            },
          },
        },
      });
      break;
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      const isTransient =
        rawMsg.includes('503') ||
        rawMsg.includes('UNAVAILABLE') ||
        rawMsg.includes('429') ||
        rawMsg.includes('overloaded') ||
        rawMsg.includes('high demand');

      if (isTransient && attempt < maxAttempts) {
        const delayMs = 900 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      if (isTransient) {
        throw new Error(
          'AI visual analysis is experiencing temporary high demand. Please click Retry AI Scan in a moment.',
        );
      }
      if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
        throw new Error(
          'AI matching credentials could not be verified. Please check the API key in Settings > Secrets.',
        );
      }
      throw new Error('AI visual comparison could not complete right now. Please try scanning again.');
    }
  }

  const rawText = (response?.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as GeminiMatchEvaluation[];
  const validCandidateIds = new Set(candidates.map((c) => c.id));

  return parsed
    .filter((entry) => validCandidateIds.has(entry.candidateId) && entry.confidenceScore >= 40)
    .map((entry) => ({
      candidateId: entry.candidateId,
      confidenceScore: Math.max(0, Math.min(100, Math.round(entry.confidenceScore))),
      visualScore: Math.max(0, Math.min(100, Math.round(entry.visualScore))),
      locationScore: Math.max(0, Math.min(100, Math.round(entry.locationScore))),
      descriptionScore: Math.max(0, Math.min(100, Math.round(entry.descriptionScore))),
      reasoning: String(entry.reasoning || '').slice(0, 600),
      matchedSignals: Array.isArray(entry.matchedSignals)
        ? entry.matchedSignals.slice(0, 5).map((s) => String(s).slice(0, 80))
        : [],
    }))
    .sort((a, b) => b.confidenceScore - a.confidenceScore);
}
