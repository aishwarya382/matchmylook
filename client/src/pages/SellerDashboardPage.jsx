import { useEffect, useState } from 'react';
import { Plus, Trash2, Store, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { value: 'jewelry', label: 'Jewelry' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'bag', label: 'Bag' },
  { value: 'belt', label: 'Belt' },
  { value: 'hairAccessories', label: 'Hair Accessory' },
  { value: 'makeup', label: 'Makeup / Lip' },
];

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('jewelry');
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#C49A6C');
  const [price, setPrice] = useState('');
  const [stylePreference, setStylePreference] = useState('western');
  const [shopUrl, setShopUrl] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/products');
      setProducts(data.products || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load catalog.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/seller/products', {
        title,
        category,
        colorName,
        colorHex,
        price: Number(price),
        stylePreference,
        ...(shopUrl.trim() ? { shopUrl: shopUrl.trim() } : {}),
      });
      setProducts((prev) => [data.product, ...prev]);
      setTitle('');
      setColorName('');
      setPrice('');
      setShopUrl('');
      toast.success('Accessory added.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not add product.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStock = async (id) => {
    try {
      const { data } = await api.patch(`/seller/products/${id}/stock`);
      setProducts((prev) => prev.map((p) => (p._id === id ? data.product : p)));
      toast.success(data.message);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update stock.'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/seller/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Removed.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete item.'));
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex items-center justify-between border-b border-stone-200/80 pb-5">
        <div>
          <h1 className="font-editorial text-4xl font-semibold text-stone-900">
            Seller Studio
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {user?.storeName || user?.name} • Accessory Catalog
          </p>
        </div>
        <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-stone-700">
          <Store className="h-3.5 w-3.5 text-terracotta" />
          {products.length} Items
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={handleAdd} className="glass-panel space-y-4 rounded-3xl p-6 lg:col-span-4">
          <h2 className="font-editorial text-2xl font-semibold text-stone-900">
            Add Accessory
          </h2>

          <input
            type="text"
            placeholder="Item title (e.g. Pearl Drop Earrings)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-xl border border-stone-200 bg-white/80 px-3.5 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white/80 px-3 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={stylePreference}
              onChange={(e) => setStylePreference(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white/80 px-3 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
            >
              <option value="western">Western</option>
              <option value="indian">Indian</option>
              <option value="indo-western">Indo-Western</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Color name"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              required
              className="col-span-2 rounded-xl border border-stone-200 bg-white/80 px-3.5 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
            />
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              aria-label="Color swatch"
              className="h-10 w-full cursor-pointer rounded-xl border border-stone-200 bg-white/80 p-1"
            />
          </div>

          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Price (USD)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-stone-200 bg-white/80 px-3.5 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
          />

          <input
            type="url"
            placeholder="Product link (optional)"
            value={shopUrl}
            onChange={(e) => setShopUrl(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white/80 px-3.5 py-2.5 text-sm focus:border-stone-900 focus:outline-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add Listing
          </button>
        </form>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-shimmer h-36 rounded-2xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-stone-900">
                No listings yet
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Add your first accessory on the left.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {products.map((item) => (
                <div
                  key={item._id}
                  className="glass-card flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-stone-400">
                      <span>{item.category}</span>
                      <span className="inline-flex items-center gap-1.5 text-stone-700">
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        {item.colorName}
                      </span>
                    </div>
                    <h3 className="mt-2 font-editorial text-xl font-semibold text-stone-900">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs capitalize text-stone-500">
                      ${Number(item.price).toFixed(2)} • {item.stylePreference}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-200/60 pt-3">
                    <button
                      type="button"
                      onClick={() => handleToggleStock(item._id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        item.inStock
                          ? 'bg-emerald-900/10 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {item.inStock ? 'In Stock' : 'Out of Stock'}
                    </button>

                    <div className="flex items-center gap-2">
                      {item.shopUrl && (
                        <a
                          href={item.shopUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-stone-500 hover:text-stone-900"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        className="text-stone-400 hover:text-rose-600"
                        aria-label="Delete listing"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
