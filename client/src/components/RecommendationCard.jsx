import { ExternalLink, ShoppingBag } from 'lucide-react';

export default function RecommendationCard({ title, data, icon: Icon }) {
  if (!data || data.item === 'Not selected') return null;

  return (
    <article className="glass-card flex flex-col justify-between rounded-2xl p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-editorial">
      <div>
        {data.imageUrl && (
          <div className="mb-3 overflow-hidden rounded-xl bg-stone-100">
            <img
              src={data.imageUrl}
              alt={data.item}
              className="h-36 w-full object-contain p-2 transition-transform duration-300 ease-out hover:scale-105"
              loading="lazy"
            />
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            {Icon && (
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sand text-stone-700">
                <Icon className="h-4 w-4" />
              </span>
            )}
            <span className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              {title}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F5] px-2.5 py-1"
            title={`Color swatch: ${data.colorName} (${data.colorHex})`}
          >
            <span
              className="h-3.5 w-3.5 rounded-full border border-black/15 shadow-inner"
              style={{ backgroundColor: data.colorHex || '#C49A6C' }}
            />
            <span className="text-[11px] font-medium text-stone-700">
              {data.colorName}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <h4 className="font-editorial text-xl font-semibold leading-snug text-stone-900">
            {data.item}
          </h4>
          {(data.priceInr || data.estimatedPriceInr) && (
            <span className="shrink-0 text-sm font-semibold text-stone-900">
              ₹{Number(data.priceInr || data.estimatedPriceInr).toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {typeof data.matchScore === 'number' && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
              {data.matchScore}% match
            </span>
          )}
          {data.material && (
            <span className="text-xs font-medium text-terracotta">{data.material}</span>
          )}
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-stone-600">{data.whyItWorks}</p>

        {data.matchBreakdown && (
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-stone-50 p-2 text-center text-[11px]">
            <div>
              <span className="block text-stone-400">Color</span>
              <span className="font-semibold text-stone-800">{data.matchBreakdown.color}%</span>
            </div>
            <div>
              <span className="block text-stone-400">Style</span>
              <span className="font-semibold text-stone-800">{data.matchBreakdown.style}%</span>
            </div>
            <div>
              <span className="block text-stone-400">Occasion</span>
              <span className="font-semibold text-stone-800">{data.matchBreakdown.occasion}%</span>
            </div>
          </div>
        )}
      </div>

      {Array.isArray(data.shopLinks) && data.shopLinks.length > 0 && (
        <div className="mt-4 border-t border-stone-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400">
              <ShoppingBag className="h-3 w-3" />
              Shop similar:
            </span>
            {data.shopLinks.slice(0, 2).map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[11px] font-medium text-stone-800 transition hover:bg-stone-900 hover:text-white"
              >
                {link.label.replace('Shop on ', '')}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
