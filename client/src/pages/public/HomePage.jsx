import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Flame, Menu, ShoppingBag, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { customerApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLenisGsap } from '../../hooks/useLenisGsap';
import { formatPaise } from '../../utils/money';
import BrandMark from '../../components/ui/BrandMark';
import PizzaVisual from '../../components/ui/PizzaVisual';
import MagneticButton from '../../components/ui/MagneticButton';
import HeroPizzaStage from '../../components/ui/HeroPizzaStage';
import Footer from '../../components/ui/Footer';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

const CRAFT_PILLARS = [
  {
    num: '01',
    title: '48-Hour Cold Ferment',
    body: 'Stone-milled Caputo flour rested for two full days so every cornicione blisters light, airy, and crisp.',
  },
  {
    num: '02',
    title: '900°F Oak-Fired Deck',
    body: 'San Marzano tomatoes and fior di latte kiss the hearth for ninety seconds—locking in char without drying the crumb.',
  },
  {
    num: '03',
    title: 'Live Kitchen Telemetry',
    body: 'Watch your pie move from dough bench to brick oven to courier in real time over WebSockets.',
  },
];

export default function HomePage() {
  const [varieties, setVarieties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const { addItem, totalCount } = useCart();
  const navigate = useNavigate();
  const rootRef = useRef(null);

  useLenisGsap(true);

  useEffect(() => {
    customerApi
      .getVarieties()
      .then((data) => setVarieties(data.varieties || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.utils.toArray('.scroll-reveal').forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        });
      });

      gsap.from('.craft-photo', {
        clipPath: 'inset(12% 0% 12% 0%)',
        scale: 1.06,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.craft-photo',
          start: 'top 80%',
          once: true,
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, [loading]);

  const handleOrderClick = (v) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    addItem({
      type: 'variety',
      varietyId: v.id,
      name: v.name,
      unitPricePaise: v.pricePaise,
      components: {
        base: v.base?.name,
        sauce: v.sauce?.name,
        cheese: v.cheese?.name,
        vegetables: (v.vegetables || []).map((veg) => veg.name),
      },
      quantity: 1,
    });
    toast.success(`${v.name} added to cart`);
  };

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col bg-cream-100 text-charcoal-900">
      {/* Editorial Topbar */}
      <header className="sticky top-0 z-40 border-b border-cream-200/10 bg-charcoal-950/95 backdrop-blur-md text-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <BrandMark to="/" theme="dark" />

          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold uppercase tracking-[0.18em] text-cream-200/80">
            <a href="#menu" className="hover:text-mustard-400 transition-colors">
              Signature Pies
            </a>
            <a href="#craft" className="hover:text-mustard-400 transition-colors">
              The Craft
            </a>
            <Link
              to={isAuthenticated ? '/build' : '/register'}
              className="hover:text-mustard-400 transition-colors"
            >
              Pizza Studio
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 text-sm">
            {isAuthenticated ? (
              <>
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-1.5 border border-cream-200/20 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-cream-100 hover:border-mustard-400 transition-colors"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Cart{totalCount > 0 ? ` (${totalCount})` : ''}</span>
                </Link>
                <Link
                  to="/dashboard"
                  className="bg-tomato-600 px-3.5 sm:px-5 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-500 transition-colors"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-block px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-200 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-tomato-600 px-3.5 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-500 transition-colors"
                >
                  Order Now
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center border border-cream-200/20 p-2 text-cream-100 hover:border-mustard-400"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-cream-200/10 bg-charcoal-950 px-5 py-4 flex flex-col gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-cream-200">
            <a
              href="#menu"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 border-b border-cream-200/10 hover:text-mustard-400"
            >
              Signature Pies
            </a>
            <a
              href="#craft"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 border-b border-cream-200/10 hover:text-mustard-400"
            >
              The Craft
            </a>
            <Link
              to={isAuthenticated ? '/build' : '/register'}
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 border-b border-cream-200/10 hover:text-mustard-400"
            >
              Pizza Studio
            </Link>
            {!isAuthenticated && (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-mustard-400"
              >
                Sign In
              </Link>
            )}
          </nav>
        )}
      </header>

      {/* HERO SECTION — Charcoal Editorial + Photorealistic Pizza Stage */}
      <section className="relative overflow-hidden bg-charcoal-950 text-cream-100 pt-8 pb-14 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
        {/* Subtle warm oven glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[520px] w-[520px] rounded-full bg-tomato-600/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-10 h-64 w-64 rounded-full bg-mustard-500/10 blur-[100px]"
        />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-6 items-center">
            {/* Left Editorial Typography */}
            <div className="md:col-span-7 space-y-5 lg:space-y-7">
              <div className="hero-reveal inline-flex items-center gap-3 border-b border-cream-200/20 pb-2 text-xs uppercase tracking-[0.22em] text-mustard-400">
                <Flame className="h-3.5 w-3.5 text-tomato-500" />
                <span>Oak-Fired · Hand-Stretched · Live Tracked</span>
              </div>

              <h1 className="hero-reveal font-display text-[2.65rem] sm:text-5xl md:text-6xl xl:text-[5.5rem] font-bold leading-[0.94] tracking-tight">
                Fire. Flour.{' '}
                <span className="block italic font-normal text-tomato-500">
                  Forty-Eight
                </span>
                <span className="block">Hours.</span>
              </h1>

              <p className="hero-reveal max-w-lg text-base sm:text-lg text-cream-200/80 leading-relaxed">
                Slow-fermented sourdough crusts, crushed San Marzano tomatoes, and
                made-to-order pies baked at 900°F—tracked live from our hearth to your
                table.
              </p>

              <div className="hero-reveal flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                <MagneticButton
                  as="a"
                  href="#menu"
                  className="inline-flex items-center justify-center gap-3 bg-tomato-600 px-7 py-4 text-sm font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-500"
                >
                  <span>Explore the Menu</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>

                <Link
                  to={isAuthenticated ? '/build' : '/register'}
                  className="inline-flex items-center justify-center gap-2 border border-cream-200/30 px-7 py-4 text-sm font-semibold uppercase tracking-wider text-cream-100 hover:border-mustard-400 hover:text-mustard-400 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isAuthenticated ? 'Build Custom Pie' : 'Create Account'}</span>
                </Link>
              </div>

              {/* Editorial Stats Row */}
              <div className="hero-reveal grid grid-cols-3 gap-3 sm:gap-6 pt-6 border-t border-cream-200/15 max-w-lg">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-cream-100 tabular-nums">
                    90s
                  </p>
                  <p className="text-xs uppercase tracking-wider text-cream-200/60 mt-1">
                    Oven Bake
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-mustard-400 tabular-nums">
                    48h
                  </p>
                  <p className="text-xs uppercase tracking-wider text-cream-200/60 mt-1">
                    Cold Ferment
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-basil-500 tabular-nums">
                    Live
                  </p>
                  <p className="text-xs uppercase tracking-wider text-cream-200/60 mt-1">
                    Socket Tracker
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Photorealistic Pizza + Handwritten Annotation */}
            <div className="md:col-span-5 relative overflow-visible">
              <div className="hidden lg:block absolute -top-2 left-2 z-20 -rotate-6 pointer-events-none">
                <p className="font-hand text-2xl text-mustard-300">
                  900°F oak-fired · move cursor →
                </p>
              </div>

              <HeroPizzaStage />

              <div className="hidden md:flex items-center justify-between border-t border-cream-200/15 pt-3 text-[11px] uppercase tracking-[0.2em] text-cream-200/50">
                <span>00 Caputo Dough · Fior Di Latte</span>
                <span>Hand-Stretched</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE TICKER — Deep Tomato Red */}
      <div className="bg-tomato-600 text-cream-100 py-3.5 overflow-hidden border-y border-tomato-800">
        <div className="animate-marquee whitespace-nowrap flex items-center gap-8 text-xs font-semibold uppercase tracking-[0.26em]">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-8">
              <span>48-Hour Sourdough</span>
              <span className="text-mustard-300">✦</span>
              <span>San Marzano DOP</span>
              <span className="text-mustard-300">✦</span>
              <span>Fior Di Latte Mozzarella</span>
              <span className="text-mustard-300">✦</span>
              <span>900°F Wood-Fired Hearth</span>
              <span className="text-mustard-300">✦</span>
              <span>Real-Time Kitchen Tracking</span>
              <span className="text-mustard-300">✦</span>
            </div>
          ))}
        </div>
      </div>

      {/* SIGNATURE MENU — Asymmetric Editorial Composition on Warm Paper Cream */}
      <section id="menu" className="bg-cream-100 bg-paper-grain py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
          <div className="scroll-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-charcoal-900/15 pb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-tomato-600">
                House Menu · Baked to Order
              </p>
              <h2 className="mt-2 font-display text-4xl sm:text-6xl font-bold tracking-tight text-charcoal-900">
                Signature <span className="italic font-normal">Pies</span>
              </h2>
            </div>
            <div className="max-w-sm space-y-2">
              <p className="text-sm text-charcoal-700">
                Every pie is stretched by hand when your ticket hits our kitchen screen.
              </p>
              <Link
                to={isAuthenticated ? '/build' : '/login'}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tomato-600 hover:text-tomato-700"
              >
                <span>Or compose your own in Pizza Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 bg-cream-200 animate-pulse" />
              ))}
            </div>
          ) : varieties.length === 0 ? (
            <div className="border border-charcoal-900/15 bg-cream-50 p-12 text-center text-sm text-charcoal-700">
              Menu items will appear here once the kitchen inventory is seeded.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {varieties.map((v, idx) => (
                <article
                  key={v.id}
                  className="scroll-reveal group flex flex-col justify-between h-full border border-charcoal-900/15 bg-cream-50 p-5"
                >
                  <div>
                    <div className="overflow-hidden bg-charcoal-900 aspect-[16/10] mb-5 relative">
                      <PizzaVisual
                        name={v.name}
                        index={idx}
                        className="w-full h-full transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 bg-charcoal-950/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-cream-100">
                        No. 0{idx + 1}
                      </span>
                      {!v.isAvailable && (
                        <span className="absolute top-3 right-3 bg-cream-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-900">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-2xl font-bold text-charcoal-900 group-hover:text-tomato-600 transition-colors">
                        {v.name}
                      </h3>
                      <span className="font-display text-xl font-bold text-charcoal-900 tabular-nums shrink-0">
                        {formatPaise(v.pricePaise)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-charcoal-700 leading-relaxed line-clamp-2 min-h-[2.75rem]">
                      {v.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 pt-4 border-t border-charcoal-900/10">
                    <span className="text-xs text-charcoal-700/80 truncate">
                      {[v.base?.name, v.sauce?.name, v.cheese?.name]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <button
                      type="button"
                      disabled={!v.isAvailable}
                      onClick={() => handleOrderClick(v)}
                      className="shrink-0 bg-charcoal-900 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {v.isAvailable
                        ? isAuthenticated
                          ? '+ Add'
                          : 'Order'
                        : 'Sold Out'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* THE CRAFT — Dark Charcoal Documentary Section */}
      <section id="craft" className="bg-charcoal-900 text-cream-100 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="craft-photo overflow-hidden aspect-[4/5] bg-charcoal-950">
              <img
                src="/images/oven-craft.jpg"
                alt="Pizzaiolo stretching dough by wood-fired oven"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-10">
            <div className="scroll-reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mustard-400">
                The SliceRush Method
              </p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl font-bold leading-tight">
                Crafted like an{' '}
                <span className="italic font-normal text-tomato-500">atelier</span>,
                delivered at speed.
              </h2>
            </div>

            <div className="space-y-8 border-t border-cream-200/15 pt-8">
              {CRAFT_PILLARS.map((item) => (
                <div key={item.num} className="scroll-reveal grid grid-cols-12 gap-4 items-start">
                  <span className="col-span-2 font-display text-2xl font-bold text-tomato-500">
                    {item.num}
                  </span>
                  <div className="col-span-10 space-y-1.5">
                    <h3 className="font-display text-xl font-bold text-cream-100">
                      {item.title}
                    </h3>
                    <p className="text-sm text-cream-200/75 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CUSTOM STUDIO INVITATION — Mustard Editorial Band */}
      <section className="bg-mustard-500 text-charcoal-950 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2 max-w-2xl">
            <p className="font-hand text-2xl text-charcoal-900">
              want to call every shot?
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
              Your Dough. <span className="italic font-normal">Your Rules.</span>
            </h2>
            <p className="text-sm sm:text-base text-charcoal-900/80">
              Select from 5 signature crusts, 5 house-simmered sauces, 4 cheeses, and up to
              6 farm-fresh toppings with instant live pricing.
            </p>
          </div>
          <MagneticButton
            as={Link}
            to={isAuthenticated ? '/build' : '/register'}
            className="inline-flex items-center justify-center gap-3 bg-charcoal-950 px-8 py-4 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-600 transition-colors shrink-0"
          >
            <span>Open Pizza Studio</span>
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>
        </div>
      </section>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}
