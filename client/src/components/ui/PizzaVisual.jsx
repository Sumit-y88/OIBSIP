const PIZZA_PHOTOS = [
  '/images/menu/margherita.jpg',
  '/images/menu/farmhouse.jpg',
  '/images/menu/veggie-paradise.jpg',
  '/images/menu/mexican-green-wave.jpg',
  '/images/menu/cheese-burst.jpg',
  '/images/menu/pesto-garden.jpg',
];

function getPizzaPhoto(name = '', index = 0) {
  const lower = name.toLowerCase();
  if (lower.includes('margherita')) return '/images/menu/margherita.jpg';
  if (lower.includes('farmhouse')) return '/images/menu/farmhouse.jpg';
  if (lower.includes('veggie') || lower.includes('paradise')) return '/images/menu/veggie-paradise.jpg';
  if (lower.includes('mexican') || lower.includes('green wave') || lower.includes('arrabbiata')) {
    return '/images/menu/mexican-green-wave.jpg';
  }
  if (lower.includes('cheese burst') || lower.includes('alfredo') || lower.includes('supreme')) {
    return '/images/menu/cheese-burst.jpg';
  }
  if (lower.includes('pesto') || lower.includes('garden') || lower.includes('spinach')) {
    return '/images/menu/pesto-garden.jpg';
  }
  return PIZZA_PHOTOS[index % PIZZA_PHOTOS.length];
}

export default function PizzaVisual({ name, index = 0, className = '', alt }) {
  const src = getPizzaPhoto(name, index);
  return (
    <img
      src={src}
      alt={alt || name || 'Artisan wood-fired pizza'}
      width={800}
      height={560}
      loading="lazy"
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}
