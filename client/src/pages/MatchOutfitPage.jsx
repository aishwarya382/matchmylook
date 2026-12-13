import { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, Bookmark, Share2, ExternalLink, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';
import UploadDropzone from '../components/UploadDropzone';

const OCCASIONS = ['Casual', 'Office / Formal', 'Party / Date Night', 'Wedding / Festive', 'Vacation'];
const STYLES = ['Modern', 'Minimalist', 'Streetwear', 'Ethnic / Fusion', 'Classic'];
const GENDERS = ['Women', 'Men', 'Unisex'];

const CATEGORY_LABELS = {
  top: 'Top',
  bottom: 'Bottom',
  footwear: 'Footwear',
  accessories: 'Accessories',
  outerwear: 'Outerwear',
};

export default function MatchOutfitPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [occasion, setOccasion] = useState('Casual');
  const [style, setStyle] = useState('Modern');
  const [gender, setGender] = useState('Women');
  const [budgetInr, setBudgetInr] = useState(3000);

  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = (selectedFile) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setResult(null);
    setSaved(false);
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setResult(null);
    setSaved(false);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please upload a clothing photo first.');
      return;
    }

    setLoading(true);
    setSaved(false);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('occasion', occasion);
      fd.append('style', style);
      fd.append('gender', gender);
      fd.append('budgetInr', String(budgetInr || 3000));

      const { data } = await api.post('/match/generate', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to style your look. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!result?.image_prompt) return;
    setRegenerating(true);
    try {
      const { data } = await api.post('/match/regenerate-image', {
        image_prompt: result.image_prompt,
      });
      setResult((prev) => ({
        ...prev,
        generatedImageUrl: data.generatedImageUrl,
        imageError: data.imageError,
      }));
      setSaved(false);
      if (data.generatedImageUrl) {
        toast.success('Generated a fresh outfit image!');
      } else {
        toast.error(data.imageError || "We couldn't create the image this time. Try again.");
      }
    } catch (err) {
      toast.error(extractApiError(err, "We couldn't create the image this time. Try again."));
    } finally {
      setRegenerating(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await api.post('/match/save', {
        uploadedImageUrl: result.uploadedImageUrl,
        generatedImageUrl: result.generatedImageUrl,
        detected_item: result.detected_item,
        best_picks: result.best_picks,
        color_palette: result.color_palette,
        occasion,
        budgetInr,
      });
      setSaved(true);
      toast.success('Saved to your Wardrobe!');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save to Wardrobe.'));
    } finally {
      setSaving(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!result) return;
    const picksText = Object.entries(result.best_picks || {})
      .filter(([, v]) => v && v.name)
      .map(([k, v]) => `• ${CATEGORY_LABELS[k] || k}: ${v.name} (${v.color}) - ₹${v.estimatedPriceInr || ''}`)
      .join('\n');
    const text = `Check out my MatchMyLook (${occasion} • ${style}) outfit!\n\n${picksText}${
      result.generatedImageUrl ? `\n\nOutfit Image: ${result.generatedImageUrl}` : ''
    }`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const buildShopUrl = (pick, store = 'myntra') => {
    const q = encodeURIComponent(pick.searchQuery || `${pick.color} ${pick.name}`);
    return store === 'ajio'
      ? `https://www.ajio.com/search/?text=${q}`
      : `https://www.myntra.com/${q}`;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-editorial text-4xl font-semibold text-stone-900">
          AI Outfit Matcher
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Upload one piece and get a complete styled outfit with AI-generated look &amp; shopping picks.
        </p>
      </div>

      {!result && !loading && (
        <form onSubmit={handleGenerate} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <UploadDropzone
            file={file}
            previewUrl={previewUrl}
            onFileSelect={handleFileSelect}
            onClear={handleClear}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Budget (₹)
              </label>
              <input
                type="number"
                min={500}
                step={100}
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!file || loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 py-3.5 px-6 text-base font-semibold text-white shadow-lg transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5" />
            Style My Look
          </button>
        </form>
      )}

      {loading && (
        <div className="glass-panel flex min-h-[340px] flex-col items-center justify-center rounded-3xl p-10 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-terracotta" />
          <h2 className="mt-4 font-editorial text-2xl font-semibold text-stone-900">
            Styling your look...
          </h2>
          <p className="mt-2 max-w-md text-sm text-stone-500">
            Analyzing your piece, picking the best matches, and generating your complete outfit image. This usually takes 10–20 seconds.
          </p>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-8">
          {/* Generated Outfit Image */}
          <div className="glass-panel overflow-hidden rounded-3xl p-4 sm:p-6">
            {result.generatedImageUrl ? (
              <div className="overflow-hidden rounded-2xl bg-stone-100">
                <img
                  src={result.generatedImageUrl}
                  alt="AI Generated Outfit"
                  className="mx-auto max-h-[560px] w-full object-contain"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
                <p className="text-sm font-medium text-amber-900">
                  {result.imageError || "We couldn't create the image this time. Try again."}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || saved}
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
              >
                <Bookmark className="h-4 w-4" />
                {saved ? 'Saved to Wardrobe' : saving ? 'Saving...' : 'Save to Wardrobe'}
              </button>

              <button
                type="button"
                onClick={handleRegenerate}
                disabled={regenerating}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
                {regenerating ? 'Regenerating...' : 'Regenerate'}
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Share2 className="h-4 w-4" />
                Share on WhatsApp
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50"
              >
                Try Another Photo
              </button>
            </div>
          </div>

          {/* Color Palette Swatches */}
          {Array.isArray(result.color_palette) && result.color_palette.length > 0 && (
            <div className="glass-panel rounded-2xl p-5">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">
                Color Palette
              </h3>
              <div className="flex flex-wrap gap-4">
                {result.color_palette.map((c, idx) => (
                  <div key={`${c.hex}-${idx}`} className="flex items-center gap-2">
                    <span
                      className="h-7 w-7 rounded-full border border-stone-200 shadow-sm"
                      style={{ backgroundColor: c.hex || '#ccc' }}
                    />
                    <span className="text-sm font-medium text-stone-700">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Best Picks per Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Object.entries(result.best_picks || {})
              .filter(([, pick]) => pick && pick.name)
              .map(([category, pick]) => (
                <div key={category} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold uppercase tracking-wider text-stone-700">
                        {CATEGORY_LABELS[category] || category}
                      </span>
                      {pick.estimatedPriceInr && (
                        <span className="text-sm font-semibold text-stone-900">
                          ₹{pick.estimatedPriceInr}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-3 font-editorial text-xl font-semibold text-stone-900">
                      {pick.name}
                    </h4>
                    <div className="mt-1 flex items-center gap-2 text-xs text-stone-500">
                      {pick.colorHex && (
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-full border border-stone-300"
                          style={{ backgroundColor: pick.colorHex }}
                        />
                      )}
                      <span>{pick.color}</span>
                    </div>
                    <p className="mt-3 text-sm text-stone-600">{pick.reason}</p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <a
                      href={buildShopUrl(pick, 'myntra')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                    >
                      Shop Myntra
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={buildShopUrl(pick, 'ajio')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                    >
                      Shop Ajio
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
