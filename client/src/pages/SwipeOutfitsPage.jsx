import { useState } from 'react';
import { Heart, X, Sparkles, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';

const INITIAL_CARDS = [
  {
    id: 'pongal-silk',
    title: 'Kanjivaram Silk Saree & Temple Gold',
    occasion: 'Festival • Pongal',
    price: 4200,
    colors: ['Maroon', 'Gold'],
    reason: 'Classic South Indian festive pairing with warm gold accents.',
  },
  {
    id: 'college-linen',
    title: 'Olive Linen Shirt & White Chinos',
    occasion: 'College • Casual',
    price: 1650,
    colors: ['Olive', 'White'],
    reason: 'Breathable all-day comfort with clean smart-casual proportions.',
  },
  {
    id: 'diwali-kurta',
    title: 'Ivory Chikankari Kurta & Nehru Jacket',
    occasion: 'Festival • Diwali',
    price: 2800,
    colors: ['Ivory', 'Navy'],
    reason: 'Effortless Indo-western festive layering for evening celebrations.',
  },
  {
    id: 'wedding-dhoti',
    title: 'Handloom Dhoti & Silk Angavastram',
    occasion: 'Wedding • Temple Visit',
    price: 3400,
    colors: ['Cream', 'Crimson'],
    reason: 'Traditional heritage drape suited for auspicious ceremonies.',
  },
];

export default function SwipeOutfitsPage() {
  const [cards, setCards] = useState(INITIAL_CARDS);
  const [liked, setLiked] = useState([]);

  const current = cards[0];

  const handleSwipe = async (direction) => {
    if (!current) return;
    if (direction === 'right') {
      setLiked((prev) => [...prev, current]);
      toast.success(`Liked: ${current.title}`);
      try {
        await api.post('/looks', { ...current, liked: true }).catch(() => {});
      } catch {
        // Best-effort sync
      }
    }
    setCards((prev) => prev.slice(1));
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-stone-900">
          Swipe Your Style
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Swipe right to like, left to skip. Likes refine your future matches.
        </p>
      </div>

      {current ? (
        <div className="glass-panel rounded-3xl p-6 shadow-editorial">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>{current.occasion}</span>
            <span>₹{current.price.toLocaleString('en-IN')}</span>
          </div>

          <div className="my-6 flex h-56 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 to-stone-100 p-6 text-center">
            <Sparkles className="mb-3 h-8 w-8 text-terracotta" />
            <h2 className="font-editorial text-2xl font-semibold text-stone-900">
              {current.title}
            </h2>
            <p className="mt-2 text-xs text-stone-600">{current.reason}</p>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => handleSwipe('left')}
              aria-label="Skip outfit"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:scale-105 hover:bg-stone-50"
            >
              <X className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => handleSwipe('right')}
              aria-label="Like outfit"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-900 text-white shadow-lg transition hover:scale-105 hover:bg-stone-800"
            >
              <Heart className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="font-editorial text-xl font-semibold text-stone-900">
            You&apos;ve reviewed all looks!
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Liked {liked.length} {liked.length === 1 ? 'outfit' : 'outfits'}.
          </p>
          <button
            type="button"
            onClick={() => setCards(INITIAL_CARDS)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Start Over
          </button>
        </div>
      )}
    </div>
  );
}
