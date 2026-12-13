/**
 * Heritage couture-house crest and classic serif wordmark for MatchMyLook.
 */
export default function BrandLogo({ showWordmark = true, size = 'md' }) {
  const crestDimensions =
    size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';

  return (
    <span className="inline-flex items-center gap-3.5 group">
      <span
        className={`relative flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 ${crestDimensions}`}
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-hidden="true"
        >
          {/* Ivory medallion ground */}
          <circle cx="24" cy="24" r="22.5" fill="#FAF8F5" />
          {/* Double engraved heritage frame */}
          <circle cx="24" cy="24" r="22" stroke="#1C1917" strokeWidth="1.2" />
          <circle
            cx="24"
            cy="24"
            r="19.2"
            stroke="#9A7448"
            strokeWidth="0.75"
            strokeDasharray="1.5 1.5"
          />

          {/* Top & bottom couture diamond accents */}
          <path d="M24 5.2L25.4 7L24 8.8L22.6 7L24 5.2Z" fill="#9A7448" />
          <path d="M24 39.2L25.4 41L24 42.8L22.6 41L24 39.2Z" fill="#9A7448" />

          {/* Interlocking classic serif "M" monogram with fine serifs */}
          <path
            d="M12.5 31.5V16.5H15.8L24 27.2L32.2 16.5H35.5V31.5H32.9V20.8L24.5 31.3H23.5L15.1 20.8V31.5H12.5Z"
            fill="#1C1917"
          />
          {/* Subtle gold shadow stroke / inner highlight */}
          <path
            d="M11 16.5H17.2M30.8 16.5H37M11 31.5H16.8M31.2 31.5H37"
            stroke="#9A7448"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Center filigree crossbar */}
          <path
            d="M19.5 14.2H28.5"
            stroke="#9A7448"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </svg>
      </span>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-editorial text-[22px] font-semibold uppercase tracking-[0.14em] text-stone-900 sm:text-2xl">
            Match My Look
          </span>
          <span className="mt-1 flex items-center gap-2">
            <span className="h-px w-4 bg-[#9A7448]/60" />
            <span className="text-[9px] font-medium uppercase tracking-[0.32em] text-[#8C683E]">
              Maison de Style
            </span>
            <span className="h-px w-4 bg-[#9A7448]/60" />
          </span>
        </span>
      )}
    </span>
  );
}
