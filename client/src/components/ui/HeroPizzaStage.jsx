import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function HeroPizzaStage() {
  const stageRef = useRef(null);
  const discRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const stage = stageRef.current;
    const disc = discRef.current;
    if (!stage || !disc) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        disc,
        { scale: 0.94 },
        { scale: 1, duration: 0.9, ease: 'power3.out' }
      );

      gsap.to(disc, {
        rotation: 18,
        ease: 'none',
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.2,
        },
      });
    }, stageRef);

    const handlePointerMove = (e) => {
      if (window.innerWidth < 768) return;
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      gsap.to(disc, {
        rotateY: nx * 14,
        rotateX: -ny * 14,
        duration: 0.6,
        ease: 'power2.out',
        transformPerspective: 1100,
      });
    };

    const handlePointerLeave = () => {
      gsap.to(disc, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.8,
        ease: 'power3.out',
      });
    };

    stage.addEventListener('pointermove', handlePointerMove, { passive: true });
    stage.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      ctx.revert();
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="relative w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 select-none"
    >
      {/* Warm Hearth Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-10 rounded-full bg-tomato-600/25 blur-[90px]"
      />

      {/* Interactive 3D-Perspective Pizza Visual (Unclipped) */}
      <div
        ref={discRef}
        className="relative w-full max-w-[300px] sm:max-w-[360px] md:max-w-[380px] lg:max-w-[460px] xl:max-w-[500px] aspect-square will-change-transform"
      >
        <img
          src="/images/hero-pizza.jpg"
          alt="Wood-fired artisan pizza with blistered crust, melted mozzarella, pepperoni, and fresh basil"
          className="w-full h-full object-contain rounded-full drop-shadow-[0_32px_48px_rgba(0,0,0,0.75)]"
          style={{
            maskImage: 'radial-gradient(circle, black 74%, transparent 94%)',
            WebkitMaskImage: 'radial-gradient(circle, black 74%, transparent 94%)',
          }}
        />
      </div>
    </div>
  );
}
