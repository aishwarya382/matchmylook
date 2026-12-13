import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Eye, Plus, Bookmark, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';

const FILTER_OCCASIONS = ['all', 'casual', 'party', 'wedding', 'office', 'traditional'];

export default function MyLooksPage() {
  const [looks, setLooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [occasionFilter, setOccasionFilter] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);

  const fetchLooks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (occasionFilter !== 'all') params.occasion = occasionFilter;
      if (savedOnly) params.saved = 'true';

      const { data } = await api.get('/looks', { params });
      setLooks(data.looks || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load your looks.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLooks();
  }, [occasionFilter, savedOnly]);

  const handleDelete = async (lookId) => {
    if (!window.confirm('Delete this look permanently?')) return;
    try {
      await api.delete(`/looks/${lookId}`);
      setLooks((prev) => prev.filter((item) => item._id !== lookId));
      toast.success('Look removed.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete look.'));
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-4xl font-semibold text-stone-900">
            My Looks
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Saved outfits and accessory pairings.
          </p>
        </div>

        <Link
          to="/upload"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
        >
          <Plus className="h-4 w-4" />
          Style New Dress
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {FILTER_OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasionFilter(occ)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                occasionFilter === occ
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSavedOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            savedOnly
              ? 'bg-terracotta text-white'
              : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:border-stone-900'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Saved Only
        </button>
      </div>

      {/* Gallery */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-3xl border border-stone-200 bg-white p-4">
              <div className="skeleton-shimmer aspect-[3/4] w-full rounded-2xl" />
              <div className="mt-4 space-y-2">
                <div className="skeleton-shimmer h-5 w-1/2 rounded" />
                <div className="skeleton-shimmer h-4 w-3/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : looks.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-dashed border-stone-300 bg-white/80 px-6 py-16 text-center">
          <h2 className="font-editorial text-3xl font-semibold text-stone-900">
            No looks found yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-500">
            {occasionFilter !== 'all' || savedOnly
              ? 'Try clearing your active filters or upload a new dress photo.'
              : 'Upload your first dress photo to get tailored jewelry, bag, shoe, and makeup pairings.'}
          </p>
          <Link
            to="/upload"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" />
            Upload a Dress
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => {
            const colors = look.dressAttributes?.colors || [];
            return (
              <article
                key={look._id}
                className="glass-card group flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-0.5 hover:shadow-editorial"
              >
                <Link
                  to={`/looks/${look._id}`}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100"
                >
                  <img
                    src={look.imageUrl}
                    alt={look.dressAttributes?.summary || 'Styled dress'}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="rounded-full bg-stone-900/85 px-3 py-1 text-xs font-medium capitalize text-white backdrop-blur-sm">
                      {look.occasion}
                    </span>
                    {look.isSaved && (
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-terracotta backdrop-blur-sm">
                        Saved
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {colors.slice(0, 3).map((c, idx) => (
                          <span
                            key={`${c.hex}-${idx}`}
                            title={c.name}
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
                        <Calendar className="h-3 w-3" />
                        {formatDate(look.createdAt)}
                      </span>
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 font-editorial text-xl font-semibold text-stone-900">
                      {look.dressAttributes?.summary || `${look.occasion} Look`}
                    </h3>
                    <p className="mt-1 text-xs capitalize text-stone-500">
                      {look.dressAttributes?.fabric} • {look.dressAttributes?.neckline} neck •{' '}
                      {look.filters?.stylePreference || 'western'}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                    <Link
                      to={`/looks/${look._id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 hover:text-terracotta"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Pairings
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(look._id)}
                      aria-label="Delete look"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
