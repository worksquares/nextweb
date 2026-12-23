/** The facts about the company, in one place. Pages read them from here and never repeat them. */
export const COMPANY = {
  name: 'Digisquares',
  legalName: 'Digisquares Technologies Private Limited',
  founded: '2021-01-20',
  foundedInWords: '20 January 2021',
  cin: 'U72900TZ2021PTC035409',
  email: 'contact@digisquares.com',
  phones: [{ show: '0422 464 2299', dial: '+914224642299' }, { show: '+91 99526 44882', dial: '+919952644882' }],
  address: {
    street: 'Diya Complex, Saravanampatti',
    city: 'Coimbatore',
    postcode: '641035',
    region: 'Tamil Nadu',
    country: 'India',
  },
};

export const DATASQUARES = 'https://datasquares.ai';

/** The menu. DataSquares is our own product and stands last: the company is about the two services. */
export const NAV = [
  { href: '/ai-agents/', label: 'AI agents' },
  { href: '/custom-ai-training/', label: 'Custom AI training' },
  { href: '/how-we-work/', label: 'How we work' },
  { href: '/company/', label: 'Company' },
  { href: '/datasquares/', label: 'DataSquares' },
];

export const LEGAL = [
  { href: '/legal/Terms/', label: 'Terms of use' },
  { href: '/legal/Privacy/', label: 'Privacy' },
  { href: '/legal/RefundPolicy/', label: 'Refunds' },
  { href: '/legal/CookiePolicy/', label: 'Cookies' },
  { href: '/legal/GDPR/', label: 'GDPR' },
];

/** The last line at the foot of every page: what stands left, and what stands right. */
export const LAST_LINE = [`© 2026 ${COMPANY.legalName}`, 'This site sets no cookies.'];
