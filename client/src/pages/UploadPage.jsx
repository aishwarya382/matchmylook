import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  History,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';
import UploadDropzone from '../components/UploadDropzone';

const CATEGORIES = [
  { id: 'lipstick', label: 'Lipstick' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'necklace', label: 'Necklace' },
  { id: 'bangles', label: 'Bangles' },
  { id: 'hip_chain', label: 'Hip Chain' },
  { id: 'maang_tikka', label: 'Maang Tikka' },
  { id: 'ring', label: 'Ring' },
  { id: 'anklet', label: 'Anklet' },
  { id: 'footwear', label: 'Footwear' },
];

const OCCASIONS = [
  { id: '', label: 'Auto-detect' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'festival', label: 'Festival' },
  { id: 'party', label: 'Party' },
  { id: 'casual', label: 'Casual' },
];

const PROGRESS_STEPS = [
  { key: 'analyzing_dress', label: 'Analyzing dress' },
  { key: 'finding_products', label: 'Finding products' },
  { key: 'building_look', label: 'Building look' },
  { key: 'creating_image', label: 'Creating image' },
];

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dressBase64, setDressBase64] = useState('');
  const [budgetInr, setBudgetInr] = useState(2000);
  const [occasion, setOccasion] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([
    'lipstick',
    'earrings',
    'necklace',
    'bangles',
    'footwear',
  ]);
  const [savePhoto, setSavePhoto] = useState(false);
  const [preselecting, setPreselecting] = useState(false);

  // Streaming & result state
  const [generating, setGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [progressMessage, setProgressMessage] = useState('');
  const [budgetError, setBudgetError] = useState(null);

  // Look & History state
  const [history, setHistory] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [rejectedIds, setRejectedIds] = useState([]);
  const [imageLoading, setImageLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [savingLook, setSavingLook] = useState(false);
  const [savedLookId, setSavedLookId] = useState('');

  const activeLook = activeIndex >= 0 ? history[activeIndex] : null;

  const handleSaveCompleteLook = async () => {
    if (!file || !activeLook || savingLook) return;
    setSavingLook(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('dressAnalysis', JSON.stringify(activeLook.dressAnalysis || {}));
      formData.append('items', JSON.stringify(activeLook.items || {}));
      formData.append('occasion', activeLook.occasion || occasion || '');

      const { data } = await api.post('/looks/save-complete', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSavedLookId(data.look?._id || 'saved');
      toast.success('Saved to My Looks!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save look.'));
    } finally {
      setSavingLook(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = async (selectedFile) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setBudgetError(null);
    const b64 = await fileToBase64(selectedFile);
    setDressBase64(b64);

    // Auto-preselect sensible categories
    setPreselecting(true);
    try {
      const fd = new FormData();
      fd.append('image', selectedFile);
      if (occasion) fd.append('occasion', occasion);
      fd.append('budgetInr', String(budgetInr || 2000));
      const { data } = await api.post('/stylist/preselect', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (Array.isArray(data.preselectedCategories) && data.preselectedCategories.length > 0) {
        setSelectedCategories(data.preselectedCategories);
      }
    } catch {
      // Keep default selection silently
    } finally {
      setPreselecting(false);
    }
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setDressBase64('');
    setHistory([]);
    setActiveIndex(-1);
    setRejectedIds([]);
    setBudgetError(null);
  };

  const toggleCategory = (id) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please upload a dress photo first.');
      return;
    }
    if (selectedCategories.length === 0) {
      toast.error('Please select at least one category.');
      return;
    }

    setGenerating(true);
    setImageLoading(true);
    setBudgetError(null);
    setCurrentStep('analyzing_dress');
    setProgressMessage('Analyzing your dress...');

    const formData = new FormData();
    formData.append('image', file);
    formData.append('budgetInr', String(budgetInr || 2000));
    if (occasion) formData.append('occasion', occasion);
    formData.append('categories', JSON.stringify(selectedCategories));
    formData.append('savePhoto', String(savePhoto));

    try {
      const token = localStorage.getItem('mml_token');
      const baseUrl = api.defaults.baseURL || '/api';
      const response = await fetch(`${baseUrl}/stylist/generate`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let createdLook = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line);

          if (evt.type === 'progress') {
            setCurrentStep(evt.step);
            setProgressMessage(evt.message);
          } else if (evt.type === 'budget_error') {
            setBudgetError(evt);
            setImageLoading(false);
            toast.error(evt.message);
          } else if (evt.type === 'look_ready') {
            createdLook = { ...evt.look, tryOnImage: null };
            setHistory((prev) => {
              const next = [...prev, createdLook];
              setActiveIndex(next.length - 1);
              return next;
            });
          } else if (evt.type === 'image_ready') {
            setImageLoading(false);
            setHistory((prev) =>
              prev.map((item, idx) =>
                idx === prev.length - 1 ? { ...item, tryOnImage: evt.tryOnImage } : item
              )
            );
          } else if (evt.type === 'error') {
            setImageLoading(false);
            toast.error(evt.message || 'Something went wrong.');
          }
        }
      }
    } catch (err) {
      setImageLoading(false);
      toast.error(err.message || 'Could not generate look.');
    } finally {
      setGenerating(false);
      setCurrentStep('');
    }
  };

  const handleNewPicture = async () => {
    if (!activeLook) return;
    setActionLoading('new-picture');
    setImageLoading(true);
    try {
      const { data } = await api.post('/stylist/new-picture', {
        dressImageBase64: dressBase64,
        dressMimeType: file?.type || 'image/jpeg',
        hasPerson: activeLook.dressAnalysis?.hasPerson,
        selectedItems: activeLook.items,
        dressAnalysis: activeLook.dressAnalysis,
      });
      const updated = { ...activeLook, tryOnImage: data.tryOnImage };
      setHistory((prev) => {
        const next = [...prev, updated];
        setActiveIndex(next.length - 1);
        return next;
      });
      toast.success('Generated a new picture!');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not generate a new picture.'));
    } finally {
      setActionLoading('');
      setImageLoading(false);
    }
  };

  const handleChangeOneItem = async (category) => {
    if (!activeLook) return;
    const currentItem = activeLook.items[category];
    const nextRejected = currentItem?.id ? [...rejectedIds, currentItem.id] : rejectedIds;
    setRejectedIds(nextRejected);

    setActionLoading(`change-${category}`);
    setImageLoading(true);
    try {
      const { data } = await api.post('/stylist/change-item', {
        categoryToChange: category,
        excludedIds: nextRejected,
        currentItems: activeLook.items,
        selectedCategories: activeLook.selectedCategories,
        budgetInr: activeLook.budgetInr,
        dressAnalysis: activeLook.dressAnalysis,
        dressImageBase64: dressBase64,
        dressMimeType: file?.type || 'image/jpeg',
        hasPerson: activeLook.dressAnalysis?.hasPerson,
      });

      const updated = {
        ...activeLook,
        items: data.items,
        totalSpent: data.totalSpent,
        remainingBudget: data.remainingBudget,
        tryOnImage: data.tryOnImage,
      };
      setHistory((prev) => {
        const next = [...prev, updated];
        setActiveIndex(next.length - 1);
        return next;
      });
      toast.success(`Replaced ${category.replace('_', ' ')}!`);
    } catch (err) {
      toast.error(extractApiError(err, `Could not replace ${category.replace('_', ' ')}.`));
    } finally {
      setActionLoading('');
      setImageLoading(false);
    }
  };

  const handleCompletelyNewLook = async () => {
    if (!activeLook) return;
    const currentIds = Object.values(activeLook.items || {})
      .map((i) => i?.id)
      .filter(Boolean);
    const nextRejected = [...new Set([...rejectedIds, ...currentIds])];
    setRejectedIds(nextRejected);

    setActionLoading('new-look');
    setImageLoading(true);
    try {
      const { data } = await api.post('/stylist/new-look', {
        excludedIds: nextRejected,
        selectedCategories: activeLook.selectedCategories,
        budgetInr: activeLook.budgetInr,
        dressAnalysis: activeLook.dressAnalysis,
        dressImageBase64: dressBase64,
        dressMimeType: file?.type || 'image/jpeg',
        hasPerson: activeLook.dressAnalysis?.hasPerson,
      });

      const updated = {
        ...activeLook,
        items: data.items,
        totalSpent: data.totalSpent,
        remainingBudget: data.remainingBudget,
        tryOnImage: data.tryOnImage,
      };
      setHistory((prev) => {
        const next = [...prev, updated];
        setActiveIndex(next.length - 1);
        return next;
      });
      toast.success('Created a completely new look!');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not create a completely new look.'));
    } finally {
      setActionLoading('');
      setImageLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-pill text-xs font-medium text-stone-700 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          Complete-Look AI Stylist
        </div>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-stone-900 tracking-tight">
          One Complete Look, Within Your Budget
        </h1>
        <p className="mt-2.5 text-stone-600 text-sm sm:text-base">
          Upload your dress photo, set your total INR budget, and get one curated product per
          category with an AI try-on preview.
        </p>
      </div>

      {/* Upload & Controls */}
      <form onSubmit={handleGenerate} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 mb-8">
        <UploadDropzone
          file={file}
          previewUrl={previewUrl}
          onFileSelect={handleFileSelect}
          onClear={handleClear}
        />

        <div className="flex items-start gap-2.5 text-xs text-stone-600 bg-white/50 rounded-xl p-3 border border-stone-200/70">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span>
              Your photo is used only to analyze your dress and generate your AI try-on preview, and
              is deleted after this session unless you choose to save it.
            </span>
            <label className="mt-1.5 flex items-center gap-2 text-stone-700 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={savePhoto}
                onChange={(e) => setSavePhoto(e.target.checked)}
                className="rounded border-stone-300 text-stone-900 focus:ring-stone-800"
              />
              Save photo for this session
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Total Budget (INR)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-semibold">
                ₹
              </span>
              <input
                type="number"
                min={200}
                step={50}
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value))}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-white/80 border border-stone-200 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-stone-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Occasion (Optional)
            </label>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 border border-stone-200 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-stone-800"
            >
              {OCCASIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Categories to Include
            </label>
            {preselecting && (
              <span className="text-xs text-amber-700 animate-pulse">
                Preselecting best categories for your dress...
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const checked = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${checked
                    ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                    : 'bg-white/70 text-stone-700 border-stone-200 hover:bg-white'
                    }`}
                >
                  {checked && <Check className="w-3.5 h-3.5" />}
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={!file || generating}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-base font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Wand2 className="w-5 h-5" />
          {generating ? progressMessage || 'Building your look...' : 'Build Complete Look'}
        </button>

        {/* Real-time progress bar */}
        {generating && (
          <div className="pt-2">
            <div className="grid grid-cols-4 gap-2">
              {PROGRESS_STEPS.map((s, idx) => {
                const activeIdx = PROGRESS_STEPS.findIndex((p) => p.key === currentStep);
                const isDone = activeIdx > idx;
                const isCurrent = activeIdx === idx;
                return (
                  <div key={s.key} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-1.5 transition-all ${isDone
                        ? 'bg-emerald-600'
                        : isCurrent
                          ? 'bg-amber-600 animate-pulse'
                          : 'bg-stone-200'
                        }`}
                    />
                    <span
                      className={`text-xs font-medium ${isCurrent ? 'text-stone-900' : isDone ? 'text-emerald-700' : 'text-stone-400'
                        }`}
                    >
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </form>

      {/* Budget Error */}
      {budgetError && (
        <div className="glass-panel rounded-2xl p-6 mb-8 border border-amber-300 bg-amber-50/70">
          <h3 className="font-editorial text-2xl font-semibold text-stone-900 mb-1">
            Budget Adjustment Needed
          </h3>
          <p className="text-stone-700 text-sm mb-3">{budgetError.message}</p>
          {budgetError.suggestedCategoryToDrop && (
            <button
              type="button"
              onClick={() => {
                toggleCategory(budgetError.suggestedCategoryToDrop);
                setBudgetError(null);
              }}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800"
            >
              Drop {budgetError.suggestedCategoryToDrop.replace('_', ' ')}
            </button>
          )}
        </div>
      )}

      {/* Complete Look Result */}
      {activeLook && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-2xl font-semibold text-stone-900">
              Your Complete Look
            </h2>
            <button
              type="button"
              onClick={handleSaveCompleteLook}
              disabled={savingLook || Boolean(savedLookId)}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-60 transition"
            >
              {savingLook ? 'Saving...' : savedLookId ? 'Saved to My Looks ✓' : 'Save Look'}
            </button>
          </div>
          {/* History switcher */}
          {history.length > 1 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <History className="w-3.5 h-3.5" />
                Look History:
              </span>
              {history.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${idx === activeIndex
                    ? 'bg-stone-900 text-white'
                    : 'bg-white/70 text-stone-700 border border-stone-200 hover:bg-white'
                    }`}
                >
                  Look {idx + 1}
                </button>
              ))}
            </div>
          )}

          {/* Large Try-On Image */}
          <div className="glass-panel rounded-3xl p-4 sm:p-6">
            <div className="relative w-full max-w-xl mx-auto aspect-[3/4] rounded-2xl overflow-hidden bg-stone-100 flex items-center justify-center">
              {imageLoading || !activeLook.tryOnImage ? (
                <div className="text-center p-6">
                  <ImageIcon className="w-10 h-10 text-stone-400 mx-auto mb-2 animate-pulse" />
                  <p className="text-sm font-medium text-stone-600">
                    Creating your AI try-on image...
                  </p>
                </div>
              ) : (
                <img
                  src={activeLook.tryOnImage.dataUrl}
                  alt="AI Try-On Preview"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="mt-3 text-center space-y-1">
              <p className="text-xs font-medium text-stone-500">
                AI preview: actual products may look different
              </p>
              {activeLook.tryOnImage?.isModelPreview && (
                <p className="text-xs text-amber-700 font-medium">
                  Shown on an AI model (dress-only photo uploaded)
                </p>
              )}
            </div>

            {/* "I don't like it" actions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {activeLook.tryOnImage?.dataUrl && (
                <a
                  href={activeLook.tryOnImage.dataUrl}
                  download="matchmylook-tryon.png"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Download
                </a>
              )}
              <button
                type="button"
                disabled={Boolean(actionLoading) || imageLoading}
                onClick={handleNewPicture}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/80 border border-stone-200 text-sm font-medium text-stone-800 hover:bg-white disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                {actionLoading === 'new-picture' ? 'Generating...' : 'New picture'}
              </button>
              <button
                type="button"
                disabled={Boolean(actionLoading) || imageLoading}
                onClick={handleCompletelyNewLook}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" />
                {actionLoading === 'new-look' ? 'Building new look...' : 'Completely new look'}
              </button>
            </div>
          </div>

          {/* One Card Per Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeLook.selectedCategories.map((cat) => {
              const item = activeLook.items?.[cat];
              if (!item) return null;
              const checkedTime = item.priceCheckedAt
                ? new Date(item.priceCheckedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
                : '';

              return (
                <div key={cat} className="glass-card rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                        {cat.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-stone-500">{item.store}</span>
                    </div>
                    <div className="aspect-square rounded-xl overflow-hidden bg-white mb-3">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-contain p-2"
                      />
                    </div>
                    <h3 className="font-medium text-stone-900 text-sm line-clamp-2 mb-1">
                      {item.title}
                    </h3>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-lg font-bold text-stone-900">₹{item.totalPrice}</span>
                      {item.deliveryCharge > 0 && (
                        <span className="text-xs text-stone-500">
                          (incl. ₹{item.deliveryCharge} delivery)
                        </span>
                      )}
                    </div>
                    {checkedTime && (
                      <p className="text-[11px] text-stone-400 mb-3">
                        price checked at {checkedTime}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-stone-200/70">
                    <a
                      href={item.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                    >
                      Buy <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      disabled={Boolean(actionLoading)}
                      onClick={() => handleChangeOneItem(cat)}
                      className="py-2 px-3 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                    >
                      {actionLoading === `change-${cat}` ? '...' : 'Change'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Budget Summary */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
                Total Spent
              </p>
              <p className="text-2xl font-bold text-stone-900">₹{activeLook.totalSpent}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
                Amount Remaining
              </p>
              <p className="text-2xl font-bold text-emerald-700">₹{activeLook.remainingBudget}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
