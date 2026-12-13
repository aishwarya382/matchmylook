export default function DressAttributesPanel({ imageUrl, dressAttributes, occasion, filters }) {
  const attrs = dressAttributes || {};
  const colors = Array.isArray(attrs.colors) ? attrs.colors : [];

  const detailPills = [
    { label: 'Pattern', value: attrs.pattern },
    { label: 'Neckline', value: attrs.neckline },
    { label: 'Sleeve', value: attrs.sleeve },
    { label: 'Length', value: attrs.length },
    { label: 'Fabric', value: attrs.fabric },
    { label: 'Detected Vibe', value: attrs.styleOccasion },
  ].filter((d) => d.value);

  return (
    <aside className="glass-panel overflow-hidden rounded-3xl">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
        <img
          src={imageUrl}
          alt="Analyzed dress"
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-stone-900/85 px-3 py-1 text-xs font-medium capitalize text-white backdrop-blur-sm">
            {occasion}
          </span>
          {filters?.stylePreference && (
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium capitalize text-stone-800 backdrop-blur-sm">
              {filters.stylePreference}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
            Vision AI Analysis
          </p>
          {attrs.summary && (
            <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{attrs.summary}</p>
          )}
        </div>

        {colors.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
              Dress Palette
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((c, idx) => (
                <div
                  key={`${c.hex}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 text-xs"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="font-medium text-stone-800">{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 border-t border-stone-100 pt-4">
          {detailPills.map((pill) => (
            <div key={pill.label} className="rounded-xl bg-[#FAF8F5] px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {pill.label}
              </p>
              <p className="mt-0.5 text-xs font-medium capitalize text-stone-800">
                {pill.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
