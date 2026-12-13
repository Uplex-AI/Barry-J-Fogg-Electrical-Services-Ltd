export interface GoogleReview {
  id: string;
  reviewerName: string;
  initials: string;
  rating: number;
  relativeTime: string;
  quote: string;
  serviceLabel: string;
}

export const GOOGLE_REVIEWS: GoogleReview[] = [
  {
    id: 'craig-w',
    reviewerName: 'Craig W',
    initials: 'CW',
    rating: 5,
    relativeTime: '3 months ago',
    serviceLabel: 'Plumbing',
    quote:
      'Thank you to Mike and his crew, Eric and Dennis, for promptly coming out and installing my new kitchen faucet. Very professional from start to finish. Highly recommend Artisan Home Services!',
  },
  {
    id: 'ryan-zaharuk',
    reviewerName: 'Ryan Zaharuk',
    initials: 'RZ',
    rating: 5,
    relativeTime: '3 months ago',
    serviceLabel: 'Sewer Line Replacement',
    quote:
      'Mike and team at Artisan Home Services replaced a damaged sewer pipe in a single day. Great care was given to plants that had to be moved during excavation and replaced post job. Very professional and courteous.',
  },
  {
    id: 'debra-koziol',
    reviewerName: 'Debra Koziol',
    initials: 'DK',
    rating: 5,
    relativeTime: '3 months ago',
    serviceLabel: 'Gas Valve Installation',
    quote:
      'Needed a next day gas valve installed. Installers on time, went above and beyond. Job priced fairly. Best service experienced.',
  },
  {
    id: 'mony-aun',
    reviewerName: 'Mony Aun',
    initials: 'MA',
    rating: 5,
    relativeTime: '9 months ago',
    serviceLabel: 'Emergency Plumbing',
    quote:
      'When a pipe burst, I needed someone trustworthy immediately. Mike arrived on time, was transparent about the costs, got to work right away, and provided detailed paperwork for my insurance claim.',
  },
  {
    id: 'ryan-sheffer',
    reviewerName: 'Ryan Sheffer',
    initials: 'RS',
    rating: 5,
    relativeTime: '9 months ago',
    serviceLabel: 'Emergency Repair',
    quote:
      'You won’t find a better plumber and team in the area. Mike came out to fix an emergency at my house and gave me great info too. From customer service to pricing and support, I wish I could give 10 stars!',
  },
  {
    id: 'sue-v',
    reviewerName: 'Sue V',
    initials: 'SV',
    rating: 5,
    relativeTime: '1 year ago',
    serviceLabel: 'Plumbing Service',
    quote:
      'We can’t say enough about how much Mike and his crew helped us! We were in a time crunch with an uncooperative township, and he was persistent and completely reliable. Thank you Mike!',
  },
  {
    id: 'jay-stallons',
    reviewerName: 'Jay Stallons',
    initials: 'JS',
    rating: 5,
    relativeTime: '1 year ago',
    serviceLabel: 'Water Heater Replacement',
    quote:
      'Mike came at 8pm on a Wednesday night to replace my broken water heater that flooded the basement. Everything was super fast, the price was more than fair, and he was reassuring during a stressful time.',
  },
  {
    id: 'stacy-james-barbis',
    reviewerName: 'Stacy & James Barbis',
    initials: 'SB',
    rating: 5,
    relativeTime: '1 year ago',
    serviceLabel: 'Hot Water Heater',
    quote:
      'Mike came out right away to replace our hot water heater that failed overnight. He had the job done by noon. I would highly recommend!',
  },
  {
    id: 'jamie-blackwell',
    reviewerName: 'Jamie Blackwell',
    initials: 'JB',
    rating: 5,
    relativeTime: '1 year ago',
    serviceLabel: 'Home Service',
    quote:
      'You want quick, reliable and honest? Use Artisan. They call you right back, they show up on time and they work hard the whole time.',
  },
];
