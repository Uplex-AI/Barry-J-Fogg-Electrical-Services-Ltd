import { useState } from 'react';

const SRC = '/assets/barry-fogg-electrical/hero-video.mp4';

export function HeroFilm({ poster, className = '' }: { poster: string; className?: string }) {
  const [reduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  if (reduced) {
    return <img src={poster} alt="" className={className} />;
  }
  return (
    <video
      className={className}
      src={SRC}
      poster={poster}
      muted
      autoPlay
      loop
      playsInline
      aria-hidden="true"
    />
  );
}
