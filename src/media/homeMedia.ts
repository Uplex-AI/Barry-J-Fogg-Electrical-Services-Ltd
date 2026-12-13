export type AmbientClip = {
  src: string;
  srcMobile: string;
  poster: string;
  startAt?: number;
};

export const HOME_MEDIA = {
  heroArrive: {
    src: '/assets/media/hero-arrive.mp4',
    srcMobile: '/assets/media/hero-arrive-m.mp4',
    poster: '/assets/media/hero-arrive-poster.webp',
    startAt: 0.92,
  },
  heroWork: {
    src: '/assets/media/hero-work.mp4',
    srcMobile: '/assets/media/hero-work-m.mp4',
    poster: '/assets/media/hero-work-repair.webp',
    startAt: 3.05,
  },
  companyWork: {
    src: '/assets/media/company-work.mp4',
    srcMobile: '/assets/media/company-work-m.mp4',
    poster: '/assets/media/company-work-poster.webp',
    startAt: 1.02,
  },
} as const satisfies Record<string, AmbientClip>;
