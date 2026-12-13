import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  Trash2,
  Gem,
  Footprints,
  ShoppingBag,
  Minus,
  Sparkles,
  Palette,
  SlidersHorizontal,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';
import DressAttributesPanel from '../components/DressAttributesPanel';
import RecommendationCard from '../components/RecommendationCard';
import FilterBar from '../components/FilterBar';
import ResultSkeleton from '../components/ResultSkeleton';

export default function ResultPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [look, setLook] = useState(location.state?.look || null);
  const [loading, setLoading] = useState(!location.state?.look);
  const [regenerating, setRegenerating] = useState(false);
  const [showRemixBar, setShowRemixBar] = useState(false);

  const [occasion, setOccasion] = useState(location.state?.look?.occasion || 'party');
  const [budget, setBudget] = useState(location.state?.look?.filters?.budget || 'mid-range');
  const [gender, setGender] = useState(location.state?.look?.filters?.gender || 'women');
  const [stylePreference, setStylePreference] = useState(
    location.state?.look?.filters?.stylePreference || 'western'
  );

  useEffect(() => {
    const fetchLook = async () => {
      try {
        const { data } = await api.get(`/looks/${id}`);
        setLook(data.look);
        setOccasion(data.look.occasion || 'casual');
        setBudget(data.look.filters?.budget || 'mid-range');
        setGender(data.look.filters?.gender || 'women');
        setStylePreference(data.look.filters?.stylePreference || 'western');
      } catch (err) {
        toast.error(extractApiError(err, 'Could not load this look.'));
        navigate('/looks', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    if (!look || look._id !== id) {
      setLoading(true);
      fetchLook();
    }
  }, [id]);

  const handleToggleSave = async () => {
    if (!look) return;
    try {
      const { data } = await api.patch(`/looks/${look._id}/save`, {
        isSaved: !look.isSaved,
      });
      setLook(data.look);
      toast.success(data.message);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update saved state.'));
    }
  };

  const handleDelete = async () => {
    if (!look) return;
    if (!window.confirm('Delete this look from your history?')) return;

    try {
      await api.delete(`/looks/${look._id}`);
      toast.success('Look deleted.');
      navigate('/looks', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete look.'));
    }
  };

  const handleRegenerate = async () => {
    if (!look) return;
    setRegenerating(true);
    try {
      const { data } = await api.post(`/looks/${look._id}/regenerate`, {
        occasion,
        budget,
        gender,
        stylePreference,
      });
      setLook(data.look);
      setShowRemixBar(false);
      toast.success(`Restyled for ${data.look.occasion}!`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to regenerate recommendations.'));
    } finally {
      setRegenerating(false);
    }
  };

  if (loading || regenerating) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <ResultSkeleton
          message={
            regenerating
              ? `Regenerating accessories for a ${occasion} (${stylePreference}) vibe...`
              : 'Loading your curated look...'
          }
        />
      </div>
    );
  }

  if (!look) return null;

  const recs = look.recommendations || {};
  const jewelry = recs.jewelry || {};
  const matchedProducts = look.matchedProducts || {};
  const bestOutfitItems = Object.values(matchedProducts.bestOutfit || {});
  const availableProducts = matchedProducts.availableProducts || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Top Action Header */}
      <div className="mb-6 flex flex-col gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/upload"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            New Look
          </Link>
          <h1 className="mt-1.5 font-editorial text-3xl font-semibold text-stone-900 sm:text-4xl">
            Your Styled Look
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowRemixBar((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              showRemixBar
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'glass-pill text-stone-800 hover:border-stone-900'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Remix
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              look.isSaved
                ? 'glass-pill text-stone-900 ring-1 ring-amber-800/30'
                : 'bg-stone-900 text-white hover:bg-stone-800'
            }`}
          >
            {look.isSaved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5 text-terracotta" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                Save
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete look"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Expandable Occasion Regenerator */}
      {showRemixBar && (
        <div className="mb-8 space-y-4">
          <FilterBar
            occasion={occasion}
            setOccasion={setOccasion}
            budget={budget}
            setBudget={setBudget}
            gender={gender}
            setGender={setGender}
            stylePreference={stylePreference}
            setStylePreference={setStylePreference}
            allowAutoDetect={false}
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowRemixBar(false)}
              className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate Recommendations
            </button>
          </div>
        </div>
      )}

      {/* Main Split View: Dress Left + Grouped Cards Right */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <DressAttributesPanel
              imageUrl={look.imageUrl}
              dressAttributes={look.dressAttributes}
              occasion={look.occasion}
              filters={look.filters}
            />
          </div>
        </div>

        <div className="space-y-8 lg:col-span-8">
          {recs.overallStylingNote && (
            <div className="glass-panel rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-terracotta">
                <Sparkles className="h-3.5 w-3.5" />
                Stylist Summary
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-800 sm:text-base">
                {recs.overallStylingNote}
              </p>
            </div>
          )}

          {/* Category 1: Jewelry */}
          <section>
            <h2 className="mb-3.5 font-editorial text-2xl font-semibold text-stone-900">
              Jewelry
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RecommendationCard title="Earrings" data={jewelry.earrings} icon={Gem} />
              <RecommendationCard title="Necklace" data={jewelry.necklace} icon={Gem} />
              <RecommendationCard title="Bracelet" data={jewelry.bracelet} icon={Gem} />
              <RecommendationCard title="Rings" data={jewelry.rings} icon={Gem} />
            </div>
          </section>

          {/* Category 2: Footwear & Bag */}
          <section>
            <h2 className="mb-3.5 font-editorial text-2xl font-semibold text-stone-900">
              Footwear & Bag
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RecommendationCard title="Footwear" data={recs.footwear} icon={Footprints} />
              <RecommendationCard title="Bag" data={recs.bag} icon={ShoppingBag} />
            </div>
          </section>

          {/* Category 3: Finishing Touches */}
          <section>
            <h2 className="mb-3.5 font-editorial text-2xl font-semibold text-stone-900">
              Finishing Touches
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RecommendationCard title="Belt / Waist" data={recs.belt} icon={Minus} />
              <RecommendationCard
                title="Hair Accessories"
                data={recs.hairAccessories}
                icon={Sparkles}
              />
              <div className="sm:col-span-2">
                <RecommendationCard
                  title="Makeup & Lip Shade"
                  data={recs.makeup}
                  icon={Palette}
                />
              </div>
            </div>
          </section>

          {/* Best Matched Outfit from Available Catalog */}
          {bestOutfitItems.length > 0 && (
            <section>
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-semibold text-stone-900">
                  Best Matched Outfit (Available Now)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Curated from In-Stock Catalog
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {bestOutfitItems.map((item) => (
                  <div
                    key={item._id}
                    className="glass-panel flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                          {item.category}
                        </span>
                        <span className="text-sm font-semibold text-stone-900">
                          ₹{item.price}
                        </span>
                      </div>
                      <h3 className="mt-2 font-semibold text-stone-900">{item.title}</h3>
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-stone-600">
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-full border border-stone-300"
                          style={{ backgroundColor: item.colorHex || '#C49A6C' }}
                        />
                        <span>{item.colorName}</span>
                        <span>•</span>
                        <span className="capitalize">{item.stylePreference}</span>
                      </div>
                    </div>
                    {item.shopUrl && (
                      <a
                        href={item.shopUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
                      >
                        Shop Product
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* All Ranked Available Products */}
          {availableProducts.length > 0 && (
            <section>
              <h2 className="mb-3.5 font-editorial text-2xl font-semibold text-stone-900">
                Available Matching Products
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {availableProducts.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-2xl border border-stone-200 bg-white/80 p-3.5 transition hover:border-stone-400"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      <span>{item.category}</span>
                      <span className="text-stone-900">₹{item.price}</span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-stone-900">
                      {item.title}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-stone-300"
                        style={{ backgroundColor: item.colorHex || '#C49A6C' }}
                      />
                      <span className="truncate">{item.colorName}</span>
                    </div>
                    {item.shopUrl && (
                      <a
                        href={item.shopUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
                      >
                        View
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
