import type { BlogPost, ContentPage, FaqItem, PromotionItem, ServiceAreasData, ServiceItem, SiteSettings } from './types';

const A = '/assets/barry-fogg-electrical';

export const IMAGE_ASSETS = {
  heroTeam: `${A}/service-ev-charger.jpg`,
  plumbing: `${A}/service-industrial-plug.jpg`,
  heating: `${A}/service-fire-alarm.jpg`,
  cooling: `${A}/service-ev-charger.jpg`,
  electrical: `${A}/service-cctv.jpg`,
  serviceAreas: `${A}/service-intruder-alarm.jpg`,
  teamVan: `${A}/service-ev-charger.jpg`,
} as const;

export const ALL_CAPTURED_ROUTES: readonly string[] = [
  '/',
  '/about-us',
  '/contact-us',
  '/service-areas',
  '/accreditations',
  '/blog',
  '/rewiring',
  '/eicr',
  '/ev-charge-points',
  '/fire-alarms',
  '/security-systems',
  '/data-cabling',
  '/industrial-power',
  '/post/what-a-landlord-eicr-is-for',
  '/post/preparing-for-an-ev-charge-point-survey',
  '/post/consumer-units-and-the-18th-edition',
];

const SEED_TS = '2026-12-11T08:00:00.000Z';
const by = 'System';

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  brandName: 'Barry J Fogg',
  legalName: 'Barry J Fogg Electrical Services Ltd',
  phoneDisplay: '0151 647 9955',
  phoneHref: 'tel:+441516479955',
  email: 'barry@barryfogg-electrical.co.uk',
  address: '164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ, UK',
  foundedYear: 2007,
  founderName: 'Barry Fogg',
  foundedStatement: 'Family-run since 2007',
  googleRating: '',
  googleReviewCount: 0,
  googleReviewsUrl: '',
  reviewsVerificationNote: 'No review quotations are published. Accreditations are shown from the supplied marks.',
  openingHoursNote: 'Monday – Thursday 08:00–16:30, Friday 08:00–15:30. Closed Saturday and Sunday.',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  yelpUrl: '',
  heroHeadline: 'Electrical work for the home you live in,',
  heroHeadlineAccent: 'the tenants you house, and the site you run.',
  heroSupportingText:
    'Barry J Fogg Electrical Services Ltd is a family-run contractor for homeowners, landlords, and commercial and industrial sites across Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West.',
  heroImageUrl: IMAGE_ASSETS.heroTeam,
  heroPrimaryCtaLabel: '0151 647 9955',
  heroSecondaryCtaLabel: 'Book a Service',
  introHeading: 'A Birkenhead electrician, still family-run.',
  introBody:
    'From emergency repairs to routine maintenance, Barry Fogg has been a qualified electrician for more than 30 years. The company was established in 2007 and is NAPIT approved, registration 2873, Part P full scope.',
  introYoutubeId: '',
  introVideoTitle: 'Electrical work across the Wirral',
  serviceAreasHeadline: 'Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West',
  serviceAreasSubheadline: 'Based at 164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ.',
  serviceAreasImageUrl: IMAGE_ASSETS.serviceAreas,
  serviceAreasVerificationNote: 'The service area is the one confirmed for the business. Individual towns are not invented beyond that list.',
  finalCtaHeadline: 'Need an electrician?',
  finalCtaSubheadline: 'Call the Birkenhead office or request a quotation. Written prices follow a survey.',
  whatsappNumber: '',
  paviorTeamId: '',
  paviorEnabled: false,
  ga4MeasurementId: '',
};

export const SERVICE_AREAS_DATA: ServiceAreasData = {
  bucks: ['Wirral', 'Birkenhead'],
  montgomery: ['Chester', 'Liverpool'],
  southernLehigh: ['North Wales', 'North West'],
};

function service(partial: Omit<ServiceItem, 'updatedAt' | 'updatedBy' | 'ctaLabel' | 'ctaHref' | 'isPublished'> & Partial<ServiceItem>): ServiceItem {
  return {
    ctaLabel: 'Book a Service',
    ctaHref: '/contact-us',
    isPublished: true,
    updatedAt: SEED_TS,
    updatedBy: by,
    ...partial,
  };
}

export const INITIAL_SERVICES: ServiceItem[] = [
  service({
    id: 'svc-rewiring',
    slug: '/rewiring',
    category: 'plumbing',
    name: 'Rewiring, consumer units & repairs',
    shortDescription: 'Rewires, consumer unit upgrades and fault-finding for homes, certified to the work completed.',
    heroSubtitle: 'Domestic rewires and consumer unit changes to BS 7671, notified through NAPIT where Part P requires it.',
    highlights: ['Full and partial rewires', 'Consumer unit upgrades with RCD or RCBO protection', 'Fault-finding and repairs', 'Electrical Installation or Minor Works certificates'],
    bodyParagraphs: [
      'A rewire or a consumer unit change is planned around the house as it is used: floors, showers, outbuildings, and whether you can stay while the power is off.',
      'New work is carried out to BS 7671, the 18th Edition. Notifiable domestic work is notified under NAPIT registration 2873, Part P full scope.',
    ],
    imageUrl: IMAGE_ASSETS.plumbing,
    sortOrder: 1,
    isFeatured: true,
    metaTitle: 'Rewiring & consumer units | Barry J Fogg Electrical',
    metaDescription: 'Domestic rewires, consumer unit upgrades and electrical repairs from Birkenhead. NAPIT 2873.',
  }),
  service({
    id: 'svc-eicr',
    slug: '/eicr',
    category: 'heating',
    name: 'EICR & certification',
    shortDescription: 'Electrical Installation Condition Reports for rented homes, landlords and commercial premises.',
    heroSubtitle: 'Condition reports with the paperwork a landlord or a commercial client can file.',
    highlights: ['EICR for private rented homes', 'Commercial inspection and testing', 'Remedial work quoted separately', 'No satisfactory result promised before the test'],
    bodyParagraphs: [
      'An EICR records the condition of an existing installation. In England, private rented homes are generally inspected at intervals of no more than five years, or sooner if the last report says so. Wales has its own rules, so the interval is confirmed for the property.',
      'C1, C2 and FI items need action. Remedial work is a separate quotation and is certified on its own.',
    ],
    imageUrl: `${A}/badge-napit.jpg`,
    sortOrder: 2,
    isFeatured: true,
    metaTitle: 'EICR & electrical testing | Barry J Fogg Electrical',
    metaDescription: 'Landlord and commercial EICR testing from a NAPIT approved contractor in Birkenhead.',
  }),
  service({
    id: 'svc-ev',
    slug: '/ev-charge-points',
    category: 'cooling',
    name: 'EV charge point installation',
    shortDescription: 'Charge points surveyed against your supply by an OLEV approved installer.',
    heroSubtitle: 'The circuit is certified, the network operator is notified, and the survey comes before the price.',
    highlights: ['OLEV approved installer', 'Survey of supply, earthing and cable route', 'DNO notification', 'Grant paperwork only when a scheme applies'],
    bodyParagraphs: [
      'Approval to install does not skip the survey. The consumer unit, the earthing, the parking position and the spare capacity are checked first. A cable that would cross a public pavement is a different job, and that is said before anything is fitted.',
      'The new circuit is installed to BS 7671. Grant values are not quoted here, because schemes change and not every home qualifies.',
    ],
    imageUrl: `${A}/service-ev-charger.jpg`,
    sortOrder: 3,
    isFeatured: true,
    metaTitle: 'EV charge point installation | Barry J Fogg Electrical',
    metaDescription: 'OLEV approved EV charge point installation across the Wirral, Liverpool and Chester.',
  }),
  service({
    id: 'svc-fire',
    slug: '/fire-alarms',
    category: 'electrical',
    name: 'Fire alarms & emergency lighting',
    shortDescription: 'Fire detection and emergency lighting for commercial premises, with certificates and a handover.',
    heroSubtitle: 'Specified with reference to BS 5839 and BS 5266. The fire risk assessment stays with the client.',
    highlights: ['Fire detection', 'Emergency lighting', 'Commissioning certificates and a log book', 'Zone chart where the system is zoned'],
    bodyParagraphs: [
      'The category of system follows the building and the fire risk assessment. Detection is specified with reference to BS 5839, and emergency lighting with reference to BS 5266.',
      'On completion you receive the commissioning certificates, as-fitted notes and a log book.',
    ],
    imageUrl: `${A}/service-fire-alarm.jpg`,
    sortOrder: 4,
    isFeatured: true,
    metaTitle: 'Fire alarms & emergency lighting | Barry J Fogg Electrical',
    metaDescription: 'Commercial fire alarms and emergency lighting, commissioned with certificates.',
  }),
  service({
    id: 'svc-security',
    slug: '/security-systems',
    category: 'electrical',
    name: 'Intruder alarms, CCTV & access control',
    shortDescription: 'Intruder alarms, CCTV, access control and door entry, handed over with a device schedule.',
    heroSubtitle: 'Specified to the premises, any insurer requirement, and how the site is staffed.',
    highlights: ['Intruder alarms', 'CCTV', 'Access control and door entry', 'Installation certificate and user handover'],
    bodyParagraphs: [
      'Existing equipment is surveyed before it is replaced. Remote monitoring, where it is wanted, is arranged with a receiving centre you choose.',
      'Handover includes an installation certificate, a schedule of devices, and time with the people who will use the system.',
    ],
    imageUrl: `${A}/service-cctv.jpg`,
    sortOrder: 5,
    isFeatured: false,
    metaTitle: 'CCTV, alarms & access control | Barry J Fogg Electrical',
    metaDescription: 'Intruder alarms, CCTV, access control and door entry for commercial and domestic premises.',
  }),
  service({
    id: 'svc-data',
    slug: '/data-cabling',
    category: 'electrical',
    name: 'Data networking & structured cabling',
    shortDescription: 'Structured cabling and data outlets for offices, tested and labelled before handover.',
    heroSubtitle: 'Outlets, cabinet position and containment agreed before the cable goes in.',
    highlights: ['Structured cabling', 'Labelled outlets', 'Test results for the links installed'],
    bodyParagraphs: [
      'The cabinet and the outlet positions are agreed against the floor layout so the installation does not have to be reworked afterwards.',
      'You receive a schedule of outlets and the test results for the cabling that was installed.',
    ],
    imageUrl: IMAGE_ASSETS.plumbing,
    sortOrder: 6,
    isFeatured: false,
    metaTitle: 'Data cabling | Barry J Fogg Electrical',
    metaDescription: 'Structured cabling and data outlets for offices and commercial units.',
  }),
  service({
    id: 'svc-industrial',
    slug: '/industrial-power',
    category: 'electrical',
    name: 'Industrial power & line installation',
    shortDescription: 'Industrial power, containment and line installation, planned around your shutdown windows.',
    heroSubtitle: 'Designed to the load, the supply and BS 7671, and to the site’s own rules.',
    highlights: ['Distribution and line installation', 'Shutdown windows agreed first', 'Inspection and test before energising', 'Electrical Installation Certificate'],
    bodyParagraphs: [
      'Drawings or a survey come before a price. A day rate is not published.',
      'Circuits are inspected and tested before they are energised. You receive an Electrical Installation Certificate for the work installed.',
    ],
    imageUrl: `${A}/service-industrial-plug.jpg`,
    sortOrder: 7,
    isFeatured: false,
    metaTitle: 'Industrial power | Barry J Fogg Electrical',
    metaDescription: 'Industrial power and line installation for workshops and plant across the North West.',
  }),
];

function page(partial: Omit<ContentPage, 'updatedAt' | 'updatedBy' | 'isPublished'> & Partial<ContentPage>): ContentPage {
  return { isPublished: true, updatedAt: SEED_TS, updatedBy: by, ...partial };
}

export const INITIAL_CONTENT_PAGES: ContentPage[] = [
  page({
    id: 'page-home',
    slug: '/',
    pageType: 'home',
    title: 'Home',
    h1: 'Barry J Fogg Electrical Services',
    heroSubtitle: 'Domestic, commercial and industrial electrical work from Birkenhead.',
    bodySections: [],
    featuredImage: IMAGE_ASSETS.heroTeam,
    metaTitle: 'Barry J Fogg Electrical Services Ltd | Birkenhead',
    metaDescription: 'NAPIT approved electrical contractor in Birkenhead. Call 0151 647 9955.',
  }),
  page({
    id: 'page-about',
    slug: '/about-us',
    pageType: 'about',
    title: 'About us',
    h1: 'Family-run since 2007',
    heroSubtitle: 'Barry Fogg started the company after more than 30 years as a qualified electrician.',
    bodySections: [
      {
        heading: 'The company',
        paragraphs: [
          'Barry J Fogg Electrical Services Ltd, company number 6171832, works from 164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ.',
          'The work covers domestic, commercial and industrial electrical services. Jobs are certified to the work that was actually done.',
        ],
      },
      {
        heading: 'What we stand behind',
        paragraphs: ['There is a 12-month workmanship guarantee on our installation. The company is fully insured. NAPIT registration 2873 is Part P full scope.'],
        bullets: ['Alcumus SafeContractor accredited', 'BS 7671 18th Edition', 'OLEV approved EV installer', 'UKAS mark shown with the NAPIT registration'],
      },
    ],
    featuredImage: `${A}/logo-bjf.jpg`,
    metaTitle: 'About Barry J Fogg Electrical Services',
    metaDescription: 'Family-run electrical contractor established in 2007 by Barry Fogg, Birkenhead.',
  }),
  page({
    id: 'page-contact',
    slug: '/contact-us',
    pageType: 'contact',
    title: 'Contact',
    h1: 'Call the Birkenhead office',
    heroSubtitle: 'Monday – Thursday 08:00–16:30. Friday 08:00–15:30. Closed at the weekend.',
    bodySections: [
      {
        heading: 'Office',
        paragraphs: ['164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ.', '0151 647 9955', 'barry@barryfogg-electrical.co.uk'],
      },
    ],
    featuredImage: '',
    metaTitle: 'Contact Barry J Fogg Electrical',
    metaDescription: 'Call 0151 647 9955 or email barry@barryfogg-electrical.co.uk.',
  }),
  page({
    id: 'page-areas',
    slug: '/service-areas',
    pageType: 'service_areas',
    title: 'Service areas',
    h1: 'Where we work',
    heroSubtitle: 'Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West.',
    bodySections: [
      {
        heading: 'From Cleveland Street',
        paragraphs: ['The office is in Birkenhead. The named service area is Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West. We do not publish a longer town list than that.'],
      },
    ],
    featuredImage: IMAGE_ASSETS.serviceAreas,
    metaTitle: 'Service areas | Barry J Fogg Electrical',
    metaDescription: 'Electrical services across Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West.',
  }),
  page({
    id: 'page-accreditations',
    slug: '/accreditations',
    pageType: 'about',
    title: 'Accreditations',
    h1: 'Accreditations',
    heroSubtitle: 'The marks below are the ones supplied for the business. SafeContractor is spelt with a C.',
    bodySections: [
      {
        heading: 'Registrations',
        paragraphs: ['NAPIT Approved, registration No. 2873, Part P full scope. Alcumus SafeContractor accredited. UKAS mark shown with that registration. BS 7671 18th Edition. OLEV approved EV installer.'],
      },
    ],
    featuredImage: `${A}/badge-napit.jpg`,
    metaTitle: 'Accreditations | Barry J Fogg Electrical',
    metaDescription: 'NAPIT 2873, Alcumus SafeContractor, UKAS, and BS 7671 18th Edition.',
  }),
  page({
    id: 'page-blog',
    slug: '/blog',
    pageType: 'blog_index',
    title: 'Insights',
    h1: 'Practical notes',
    heroSubtitle: 'Short guidance for landlords, homeowners and facilities. Not case studies, and not quotations.',
    bodySections: [],
    featuredImage: '',
    metaTitle: 'Insights | Barry J Fogg Electrical',
    metaDescription: 'Notes on EICRs, EV charge point surveys, and consumer unit upgrades.',
  }),
];

function post(partial: Omit<BlogPost, 'updatedAt' | 'updatedBy' | 'isPublished'> & Partial<BlogPost>): BlogPost {
  return { isPublished: true, updatedAt: SEED_TS, updatedBy: by, ...partial };
}

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  post({
    id: 'post-eicr',
    slug: '/post/what-a-landlord-eicr-is-for',
    title: 'What a landlord EICR is for',
    excerpt: 'An Electrical Installation Condition Report describes the installation that is already there. It is not a certificate for new work.',
    body: [
      'In England, private rented homes are generally inspected at intervals of no more than five years, or sooner if the previous report sets a shorter period. A copy is given to the tenants. Wales has its own housing rules.',
      'C1 is danger present. C2 is potentially dangerous. FI is further investigation. C3 is improvement recommended. An unsatisfactory report means C1, C2 or FI items need action.',
      'Remedial work is a separate instruction. Barry J Fogg Electrical Services Ltd does not quote a pass before the test.',
    ],
    category: 'EICR',
    featuredImage: IMAGE_ASSETS.heating,
    imageAlt: 'White optical smoke alarm, used here as a stand-in for safety equipment rather than a specific EICR.',
    seoTitle: 'What a landlord EICR is for',
    seoDescription: 'How an Electrical Installation Condition Report is used for private rented homes in England.',
    publishedAt: '2026-11-04',
  }),
  post({
    id: 'post-ev',
    slug: '/post/preparing-for-an-ev-charge-point-survey',
    title: 'Preparing for an EV charge point survey',
    excerpt: 'An OLEV approval means the installer can carry out the work. It does not mean every driveway can take a charge point without changes.',
    body: [
      'A photograph of the consumer unit and a note of where the car parks will save a second visit. If the cable would have to cross a public pavement, say so at the start.',
      'The survey looks at the supply, the earthing, the spare ways in the board, and the route to the parking place.',
      'The circuit is certified and the network operator is notified. Grant schemes change. Eligibility is checked for the installation in front of us.',
    ],
    category: 'EV',
    featuredImage: `${A}/service-ev-charger.jpg`,
    imageAlt: 'Rolec EV charge point on a grey block wall.',
    seoTitle: 'Preparing for an EV charge point survey',
    seoDescription: 'What to have ready before an OLEV approved installer surveys a charge point.',
    publishedAt: '2026-10-14',
  }),
  post({
    id: 'post-cu',
    slug: '/post/consumer-units-and-the-18th-edition',
    title: 'Consumer units and the 18th Edition',
    excerpt: 'A consumer unit upgrade is a new assembly, with protection that matches the circuits, certified to the work that was done.',
    body: [
      'BS 7671, the 18th Edition, is the standard new electrical work is carried out to. On a board change that usually means RCD or RCBO protection for the circuits the unit serves.',
      'If the cables are sound, the board can be changed and the circuits reconnected and tested. A circuit that is not sound is reported and quoted separately.',
      'Notifiable domestic work is notified through NAPIT, registration 2873.',
    ],
    category: 'Rewiring',
    featuredImage: IMAGE_ASSETS.plumbing,
    imageAlt: 'Blue industrial plug, illustrating electrical equipment rather than a consumer unit.',
    seoTitle: 'Consumer units and the 18th Edition',
    seoDescription: 'What a consumer unit change involves under BS 7671.',
    publishedAt: '2026-09-22',
  }),
];

export const INITIAL_FAQS: FaqItem[] = [
  { id: 'faq-napit', question: 'Are you NAPIT approved?', answer: 'Yes. Registration No. 2873, Part P full scope. Notifiable domestic work is notified through that registration.', targetPage: 'home', sortOrder: 1, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
  { id: 'faq-areas', question: 'Where do you work?', answer: 'Wirral, Birkenhead, Chester, Liverpool, North Wales and the North West. The office is at 164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ.', targetPage: 'home', sortOrder: 2, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
  { id: 'faq-hours', question: 'What are the office hours?', answer: 'Monday to Thursday, 08:00–16:30. Friday, 08:00–15:30. Closed Saturday and Sunday.', targetPage: 'home', sortOrder: 3, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
  { id: 'faq-guarantee', question: 'Do you guarantee the work?', answer: 'There is a 12-month workmanship guarantee on installation carried out by the company. You also receive the certificate that matches the job.', targetPage: 'home', sortOrder: 4, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
  { id: 'faq-ev', question: 'Can you install an EV charge point?', answer: 'Yes. The company is an OLEV approved installer. Every installation is surveyed against the supply before it is quoted.', targetPage: 'home', sortOrder: 5, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
  { id: 'faq-price', question: 'Can you give a price from this page?', answer: 'No. Written quotations follow a survey. Two installations that sound similar are rarely the same amount of work.', targetPage: 'all', sortOrder: 6, isPublished: true, updatedAt: SEED_TS, updatedBy: by },
];

export const INITIAL_PROMOTION: PromotionItem = {
  id: 'promo-guarantee',
  title: '12-month workmanship guarantee',
  summary: 'On installation carried out by Barry J Fogg Electrical Services Ltd. Fully insured. NAPIT 2873.',
  ctaLabel: 'Book a Service',
  ctaHref: '/contact-us',
  imageUrl: '',
  isActive: true,
  updatedAt: SEED_TS,
  updatedBy: by,
};
