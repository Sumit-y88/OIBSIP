import BrandMark from './BrandMark';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-cream-100 bg-paper-grain text-charcoal-900">
      {/* Left Editorial Photo Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-charcoal-950 text-cream-100 flex-col justify-between p-10 overflow-hidden">
        <img
          src="/images/oven-craft.jpg"
          alt="SliceRush wood-fired hearth"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="relative z-10">
          <BrandMark to="/" theme="dark" />
        </div>
        <div className="relative z-10 space-y-4">
          <p className="font-hand text-2xl text-mustard-300">900°F oak-fired deck</p>
          <h2 className="font-display text-4xl font-bold leading-tight">
            Forty-eight hours in the dough. Ninety seconds in the fire.
          </h2>
          <p className="text-sm text-cream-200/75 max-w-sm">
            Sign in to order house pies, compose your own in Pizza Studio, and track your
            kitchen ticket live.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="lg:hidden">
            <BrandMark to="/" theme="light" />
          </div>

          <div className="border-b border-charcoal-900/15 pb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
              SliceRush Account
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-sm text-charcoal-700">{subtitle}</p>}
          </div>

          <div className="border border-charcoal-900/15 bg-cream-50 p-6 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
