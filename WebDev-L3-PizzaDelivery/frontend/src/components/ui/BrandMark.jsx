import { Link } from 'react-router-dom';

export default function BrandMark({ to = '/', theme = 'dark' }) {
  const textColor = theme === 'dark' ? 'text-cream-100' : 'text-charcoal-900';
  const subColor = theme === 'dark' ? 'text-cream-200/70' : 'text-charcoal-700';

  return (
    <Link to={to} className="group inline-flex items-center gap-3 focus:outline-none">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-tomato-600 text-cream-100 transition-transform duration-300 group-hover:rotate-12">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M16 4L28 25.5C24.5 27.5 20.4 28.5 16 28.5C11.6 28.5 7.5 27.5 4 25.5L16 4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="17" r="2" fill="#F2B134" />
          <circle cx="19" cy="22" r="1.8" fill="#FFF8EE" />
          <circle cx="12.5" cy="22.5" r="1.6" fill="#F2B134" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-display text-xl font-bold tracking-tight ${textColor}`}>
          SliceRush
        </span>
        <span className={`text-[10px] font-medium uppercase tracking-[0.22em] ${subColor}`}>
          Wood-Fired Kitchen
        </span>
      </span>
    </Link>
  );
}
