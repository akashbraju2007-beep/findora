import { useState, useRef, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { validateReportStep } from '../lib/matching';
import {
  ITEM_CATEGORIES,
  type AppView,
  type ItemCategory,
  type ItemMatch,
  type ItemReport,
  type ItemReportType,
  type ReportFormInput,
  type UserProfile,
} from '../lib/types';

interface ReportWizardProps {
  type: ItemReportType;
  user: UserProfile | null;
  onReportCreated: (item: ItemReport, newMatches: ItemMatch[]) => void;
  onInspectItem: (item: ItemReport) => void;
  onNavigate: (view: AppView) => void;
}

const FOUND_CONDITIONS = [
  'Excellent — in my possession',
  'Good — handed to venue or security desk',
  'Minor wear — safe in custody',
  'Damaged — needs urgent pickup',
];

const REFERENCE_GALLERY = [
  { label: 'Silver Headphones', url: '/src/assets/images/item_headphones_silver_1796883959224.jpg' },
  { label: 'Leather Wallet', url: '/src/assets/images/item_leather_wallet_1796883957935.jpg' },
  { label: 'Mirrorless Camera', url: '/src/assets/images/item_camera_mirrorless_1796883960305.jpg' },
  { label: 'Commuter Backpack', url: '/src/assets/images/item_backpack_canvas_1796883962315.jpg' },
  { label: 'Car Keys', url: '/src/assets/images/item_keys_brass_1796883960516.jpg' },
  { label: 'Chronograph Watch', url: '/src/assets/images/item_watch_chronograph_1796883961279.jpg' },
];

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function getDefaultDateTime(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function ReportWizard({
  type,
  user,
  onReportCreated,
  onInspectItem,
  onNavigate,
}: ReportWizardProps) {
  const isLost = type === 'lost';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<ReportFormInput>({
    type,
    itemName: '',
    category: 'Electronics',
    description: '',
    imageUrl: '',
    location: '',
    eventDate: getDefaultDateTime(),
    distinguishingFeatures: '',
    conditionOrStatus: isLost ? '' : FOUND_CONDITIONS[0],
    additionalInfo: '',
    reporterName: user?.fullName ?? '',
    reporterEmail: user?.email ?? '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Submission completion state
  const [submittedItem, setSubmittedItem] = useState<ItemReport | null>(null);
  const [matchedResults, setMatchedResults] = useState<ItemMatch[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [retryingAi, setRetryingAi] = useState(false);

  const updateField = <K extends keyof ReportFormInput>(key: K, value: ReportFormInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setSubmitError(null);
    try {
      const dataUrl = await compressImageFile(file);
      updateField('imageUrl', dataUrl);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: err instanceof Error ? err.message : 'Unable to process image.',
      }));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleNextStep = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const check = validateReportStep(step, { ...form, type });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    if (step < 3) {
      setStep((step + 1) as 1 | 2 | 3);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step !== 3) return;
    const check = validateReportStep(3, { ...form, type });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    try {
      const result = await api.submitReport({ ...form, type });
      setSubmittedItem(result.item);
      setMatchedResults(result.matches);
      setAiError(result.aiMatchError);
      onReportCreated(result.item, result.matches);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryAiScan = async () => {
    if (!submittedItem) return;
    setRetryingAi(true);
    setAiError(null);
    try {
      const res = await api.triggerAiScan(submittedItem.id);
      setMatchedResults(res.matches);
      onReportCreated(submittedItem, res.matches);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI scan failed.');
    } finally {
      setRetryingAi(false);
    }
  };

  const resetWizard = () => {
    setSubmittedItem(null);
    setMatchedResults([]);
    setAiError(null);
    setStep(1);
    setErrors({});
    setForm({
      type,
      itemName: '',
      category: 'Electronics',
      description: '',
      imageUrl: '',
      location: '',
      eventDate: getDefaultDateTime(),
      distinguishingFeatures: '',
      conditionOrStatus: isLost ? '' : FOUND_CONDITIONS[0],
      additionalInfo: '',
      reporterName: user?.fullName ?? '',
      reporterEmail: user?.email ?? '',
    });
  };

  // --- Post-Submission Success & Investigation Status Screen ---
  if (submittedItem) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <div
          data-testid="report-success-panel"
          className="rounded-2xl border border-white/10 bg-[#12121C] p-7 sm:p-9"
        >
          <div className="flex flex-col items-start justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/15 text-[#22C55E]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#22C55E]">
                  {isLost ? 'Lost Item Report Logged' : 'Found Item Report Logged'}
                </p>
                <h1 className="mt-0.5 font-display text-2xl font-bold text-white">
                  Investigation Active
                </h1>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090F] px-4 py-2.5 text-left sm:text-right">
              <p className="text-[11px] text-[#A1A1AA]">Unique Report ID</p>
              <p
                data-testid="generated-report-code"
                className="font-mono text-base font-semibold text-[#C4B5FD] tabular-nums"
              >
                {submittedItem.reportCode}
              </p>
            </div>
          </div>

          {/* Investigation Status Summary */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#09090F]/70 p-4">
              <p className="text-xs text-[#A1A1AA]">Item</p>
              <p className="mt-1 truncate text-sm font-semibold text-white">
                {submittedItem.itemName}
              </p>
              <p className="mt-0.5 text-xs text-[#71717A]">{submittedItem.category}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#09090F]/70 p-4">
              <p className="text-xs text-[#A1A1AA]">Location Logged</p>
              <p className="mt-1 truncate text-sm font-semibold text-white">
                {submittedItem.location}
              </p>
              <p className="mt-0.5 text-xs text-[#71717A]">{submittedItem.eventDate.replace('T', ' ')}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#09090F]/70 p-4">
              <p className="text-xs text-[#A1A1AA]">AI Investigation Status</p>
              <p className="mt-1 text-sm font-semibold text-[#22D3EE]">
                {matchedResults.length > 0
                  ? `${matchedResults.length} Candidate Match${matchedResults.length > 1 ? 'es' : ''} Found`
                  : 'Monitoring Incoming Reports'}
              </p>
              <p className="mt-0.5 text-xs text-[#71717A]">Indexed in case ledger</p>
            </div>
          </div>

          {/* AI Match Error Banner (honest propagation, never faked) */}
          {aiError && (
            <div
              role="alert"
              className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-amber-100">
                    Your report was saved, but the live AI scan could not complete
                  </p>
                  <p className="mt-0.5 text-amber-200/80">{aiError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRetryAiScan}
                disabled={retryingAi}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 text-xs font-medium text-amber-100 hover:bg-amber-500/30 disabled:opacity-60"
              >
                {retryingAi ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Retry AI Scan</span>
              </button>
            </div>
          )}

          {/* AI Matched Candidates */}
          {matchedResults.length > 0 && (
            <div className="mt-7">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ScanLine className="h-4 w-4 text-[#8B5CF6]" aria-hidden="true" />
                <span>Immediate AI Match Findings</span>
              </div>

              <div className="mt-3 space-y-3">
                {matchedResults.map((match) => {
                  const counterpart = isLost ? match.foundItem : match.lostItem;
                  if (!counterpart) return null;
                  return (
                    <div
                      key={match.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#8B5CF6]/35 bg-[#09090F] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {counterpart.imageUrl && (
                          <img
                            src={counterpart.imageUrl}
                            alt={counterpart.itemName}
                            referrerPolicy="no-referrer"
                            className="h-16 w-20 shrink-0 rounded-lg object-cover border border-white/10"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                            <span className="font-mono font-semibold text-[#22C55E] tabular-nums">
                              {match.confidenceScore}% confidence
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{counterpart.reportCode}</span>
                          </div>
                          <p className="mt-0.5 truncate font-display text-sm font-semibold text-white">
                            {counterpart.itemName}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-[#A1A1AA]">
                            {match.aiReasoning}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onInspectItem(submittedItem)}
                        className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white hover:bg-[#7C3AED]"
                      >
                        Inspect Match
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Next Action Controls */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
            <button
              type="button"
              onClick={() => onInspectItem(submittedItem)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 text-sm font-semibold text-white hover:bg-[#7C3AED]"
            >
              <span>View Full Case Dossier</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex h-11 items-center rounded-xl border border-white/15 bg-[#09090F] px-5 text-sm font-medium text-white hover:bg-white/5"
            >
              Browse Discover Items
            </button>
            <button
              type="button"
              onClick={resetWizard}
              className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-medium text-[#A1A1AA] hover:text-white"
            >
              File Another Report
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="mb-8">
        <p
          className={`text-xs font-medium ${isLost ? 'text-[#A78BFA]' : 'text-[#22D3EE]'}`}
        >
          {isLost ? 'Lost Item Intake' : 'Found Item Intake'}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
          {isLost ? 'Report a Lost Belonging' : 'Report a Found Belonging'}
        </h1>
        <p className="mt-2 text-sm text-[#A1A1AA]">
          {isLost
            ? 'Provide clear details and an optional reference photo so FINDORA can scan incoming found reports automatically.'
            : 'Help reunite a discovered item with its owner. Our AI compares your submission against active lost reports immediately.'}
        </p>
      </div>

      {/* Step Progress Indicator */}
      <div className="mb-8 grid grid-cols-3 gap-3">
        {[
          { num: 1 as const, label: '01. Item Details' },
          { num: 2 as const, label: '02. Photo & Traits' },
          { num: 3 as const, label: '03. Location & Contact' },
        ].map((item) => {
          const isCurrent = step === item.num;
          const isDone = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num);
              }}
              className={`flex flex-col rounded-xl border p-3.5 text-left transition-colors ${
                isCurrent
                  ? isLost
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                    : 'border-[#06B6D4] bg-[#06B6D4]/10'
                  : isDone
                    ? 'border-[#22C55E]/35 bg-[#12121C]'
                    : 'border-white/[0.08] bg-[#12121C]/60 opacity-65'
              }`}
            >
              <span className="font-mono text-xs text-[#A1A1AA]">Step {item.num} of 3</span>
              <span className="mt-1 text-sm font-medium text-white">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-Step Form Container */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-white/10 bg-[#12121C] p-6 sm:p-8"
      >
        {submitError && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {/* STEP 1: Item Name, Category, Detailed Description */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label htmlFor="item-name" className="block text-sm font-medium text-white">
                Item Name
              </label>
              <input
                id="item-name"
                type="text"
                value={form.itemName}
                onChange={(e) => updateField('itemName', e.target.value)}
                placeholder={
                  isLost
                    ? 'e.g., Matte Silver Wireless Headphones'
                    : 'e.g., Cognac Brown Leather Bifold Wallet'
                }
                className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
              {errors.itemName && (
                <p className="mt-1.5 text-xs text-red-400">{errors.itemName}</p>
              )}
            </div>

            <div>
              <label htmlFor="item-category" className="block text-sm font-medium text-white">
                Item Category
              </label>
              <select
                id="item-category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value as ItemCategory)}
                className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#09090F] text-white">
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 text-xs text-red-400">{errors.category}</p>
              )}
            </div>

            <div>
              <label htmlFor="item-description" className="block text-sm font-medium text-white">
                Detailed Description
              </label>
              <textarea
                id="item-description"
                rows={4}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe color, brand, material, size, contents, or notable design elements..."
                className="mt-2 w-full rounded-xl border border-white/12 bg-[#09090F] p-4 text-sm leading-relaxed text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs text-red-400">{errors.description}</p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Image Upload, Condition (Found), Distinguishing Characteristics */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-white">
                {isLost ? 'Upload Item Photo (Optional but boosts AI accuracy)' : 'Upload Photo of Found Item'}
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload item image file"
              />

              {form.imageUrl ? (
                <div className="mt-2 overflow-hidden rounded-xl border border-white/12 bg-[#09090F]">
                  <div className="relative aspect-[16/9] max-h-64 w-full overflow-hidden">
                    <img
                      src={form.imageUrl}
                      alt="Uploaded item preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-xs">
                    <span className="text-[#A1A1AA]">Image ready for AI visual inspection</span>
                    <button
                      type="button"
                      onClick={() => updateField('imageUrl', '')}
                      className="inline-flex items-center gap-1.5 font-medium text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="mt-2 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#09090F]/80 px-6 py-8 text-center transition-colors hover:border-[#8B5CF6]/70 hover:bg-[#09090F]"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-7 w-7 animate-spin text-[#8B5CF6]" />
                  ) : (
                    <ImagePlus className="h-7 w-7 text-[#8B5CF6]" aria-hidden="true" />
                  )}
                  <p className="mt-3 text-sm font-medium text-white">
                    {uploadingImage ? 'Preparing image...' : 'Click to upload JPG, PNG, or WebP'}
                  </p>
                  <p className="mt-1 text-xs text-[#71717A]">
                    Automatically optimized for FINDORA visual analysis
                  </p>
                </button>
              )}

              {/* Sample Studio Reference Picker for fast testing */}
              <div className="mt-4">
                <p className="text-xs text-[#A1A1AA]">Or attach a sample visual evidence photo:</p>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {REFERENCE_GALLERY.map((sample) => {
                    const active = form.imageUrl === sample.url;
                    return (
                      <button
                        key={sample.url}
                        type="button"
                        onClick={() => updateField('imageUrl', sample.url)}
                        className={`overflow-hidden rounded-lg border text-left transition-all ${
                          active
                            ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/40'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <img
                          src={sample.url}
                          alt={sample.label}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <span className="block truncate px-1.5 py-1 text-[10px] text-[#A1A1AA]">
                          {sample.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errors.imageUrl && (
                <p className="mt-1.5 text-xs text-red-400">{errors.imageUrl}</p>
              )}
            </div>

            {!isLost && (
              <div>
                <label htmlFor="item-condition" className="block text-sm font-medium text-white">
                  Item Condition &amp; Custody Status
                </label>
                <select
                  id="item-condition"
                  value={form.conditionOrStatus}
                  onChange={(e) => updateField('conditionOrStatus', e.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/30"
                >
                  {FOUND_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond} className="bg-[#09090F] text-white">
                      {cond}
                    </option>
                  ))}
                </select>
                {errors.conditionOrStatus && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.conditionOrStatus}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="distinguishing-features" className="block text-sm font-medium text-white">
                Distinguishing Characteristics
              </label>
              <input
                id="distinguishing-features"
                type="text"
                value={form.distinguishingFeatures}
                onChange={(e) => updateField('distinguishingFeatures', e.target.value)}
                placeholder="e.g., Small scratch on right earcup, initials engraved, brass tag"
                className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
            </div>
          </div>
        )}

        {/* STEP 3: Location, Date/Time, Additional Info, Reporter Contact */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="item-location" className="block text-sm font-medium text-white">
                  {isLost ? 'Last Seen Location' : 'Found Location'}
                </label>
                <input
                  id="item-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="e.g., Terminal 2 Gate B14 Lounge"
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
                {errors.location && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.location}</p>
                )}
              </div>

              <div>
                <label htmlFor="event-date" className="block text-sm font-medium text-white">
                  {isLost ? 'Date & Approximate Time Lost' : 'Date & Time Found'}
                </label>
                <input
                  id="event-date"
                  type="datetime-local"
                  value={form.eventDate}
                  onChange={(e) => updateField('eventDate', e.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 font-mono text-sm text-white focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
                {errors.eventDate && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.eventDate}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="additional-info" className="block text-sm font-medium text-white">
                Additional Information
              </label>
              <textarea
                id="additional-info"
                rows={3}
                value={form.additionalInfo}
                onChange={(e) => updateField('additionalInfo', e.target.value)}
                placeholder={
                  isLost
                    ? 'Any extra context, reward note, or proof-of-ownership detail...'
                    : 'Where the item can be collected (e.g., Security Desk Locker #4) or verification question...'
                }
                className="mt-2 w-full rounded-xl border border-white/12 bg-[#09090F] p-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
              <div>
                <label htmlFor="reporter-name" className="block text-sm font-medium text-white">
                  Your Full Name
                </label>
                <input
                  id="reporter-name"
                  type="text"
                  value={form.reporterName}
                  onChange={(e) => updateField('reporterName', e.target.value)}
                  placeholder="Alex Mercer"
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
                {errors.reporterName && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.reporterName}</p>
                )}
              </div>

              <div>
                <label htmlFor="reporter-email" className="block text-sm font-medium text-white">
                  Email for AI Match Alerts
                </label>
                <input
                  id="reporter-email"
                  type="email"
                  value={form.reporterEmail}
                  onChange={(e) => updateField('reporterEmail', e.target.value)}
                  placeholder="alex@example.com"
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-[#09090F] px-4 text-sm text-white placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30"
                />
                {errors.reporterEmail && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.reporterEmail}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2 | 3)}
              disabled={submitting}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-white hover:bg-white/5 disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-medium text-[#A1A1AA] hover:text-white"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              key="wizard-next-button"
              type="button"
              onClick={handleNextStep}
              className={`inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-colors ${
                isLost
                  ? 'bg-[#8B5CF6] hover:bg-[#7C3AED]'
                  : 'bg-[#06B6D4] text-[#09090F] hover:bg-[#22D3EE]'
              }`}
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              key="wizard-submit-button"
              type="submit"
              disabled={submitting}
              className={`inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold transition-colors disabled:opacity-60 ${
                isLost
                  ? 'bg-[#8B5CF6] text-white hover:bg-[#7C3AED]'
                  : 'bg-[#06B6D4] text-[#09090F] hover:bg-[#22D3EE]'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving &amp; Running AI Match...</span>
                </>
              ) : (
                <>
                  <span>{isLost ? 'Submit Lost Report & Scan' : 'Submit Found Report & Scan'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
