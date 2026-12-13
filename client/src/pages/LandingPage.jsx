import { Link } from 'react-router-dom';
import { Sparkles, Camera, Palette, Bookmark, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-stone-700">
              <Sparkles className="h-3.5 w-3.5 text-terracotta" />
              AI Accessory Stylist
            </span>

            <h1 className="mt-6 font-editorial text-5xl font-semibold leading-[1.05] tracking-tight text-stone-900 sm:text-6xl">
              Upload your dress.{' '}
              <span className="italic text-terracotta">Master</span> every detail.
            </h1>

            <p className="mt-4 max-w-md text-base leading-relaxed text-stone-600">
              Instant jewelry, footwear, bag, and lip pairings tailored to your outfit.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to={isAuthenticated ? '/upload' : '/register'}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-800"
              >
                {isAuthenticated ? 'Style a Dress' : 'Get Started'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="glass-pill inline-flex items-center justify-center rounded-full px-7 py-3.5 text-sm font-semibold text-stone-800 transition hover:border-stone-900"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {/* Editorial Preview Card */}
          <div className="lg:col-span-5">
            <div className="glass-panel relative rounded-[2rem] p-5">
              <div className="flex items-center justify-between border-b border-stone-200/60 pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Sample Edit
                  </p>
                  <p className="font-editorial text-xl font-semibold text-stone-900">
                    Emerald Satin Midi
                  </p>
                </div>
                <span className="rounded-full bg-sand px-3 py-1 text-xs font-medium text-stone-700">
                  Party
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {[
                  {
                    cat: 'Earrings',
                    item: 'Champagne Gold Drops',
                    hex: '#D4AF37',
                    color: 'Gold',
                    note: 'Frames the open neckline.',
                  },
                  {
                    cat: 'Footwear',
                    item: 'Espresso Suede Heels',
                    hex: '#4A3525',
                    color: 'Espresso',
                    note: 'Balances rich jewel tones.',
                  },
                  {
                    cat: 'Lip Shade',
                    item: 'Spiced Berry Matte',
                    hex: '#7A2E3A',
                    color: 'Berry',
                    note: 'Crisp evening contrast.',
                  },
                ].map((sample) => (
                  <div
                    key={sample.cat}
                    className="glass-card rounded-2xl p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        {sample.cat}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-700">
                        <span
                          className="h-3 w-3 rounded-full border border-black/10"
                          style={{ backgroundColor: sample.hex }}
                        />
                        {sample.color}
                      </span>
                    </div>
                    <p className="mt-1 font-editorial text-lg font-semibold text-stone-900">
                      {sample.item}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-stone-600">{sample.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-white/70 bg-white/35 py-16 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">
              How It Works
            </p>
            <h2 className="mt-2 font-editorial text-3xl font-semibold text-stone-900 sm:text-4xl">
              Three steps to a finished look.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Camera,
                step: '01',
                title: 'Upload Dress',
                desc: 'Drop a photo and choose your occasion.',
              },
              {
                icon: Palette,
                step: '02',
                title: 'AI Analysis',
                desc: 'Reads color, fabric, cut, and neckline.',
              },
              {
                icon: Bookmark,
                step: '03',
                title: 'Curated Pairings',
                desc: 'Save looks or remix by occasion.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="glass-panel rounded-3xl p-6 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-900 text-white">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span className="font-editorial text-2xl font-semibold text-stone-300">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-editorial text-2xl font-semibold text-stone-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
