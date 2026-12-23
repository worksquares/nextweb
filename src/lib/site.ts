/** The facts about the company, in one place. Pages read them from here and never repeat them. */
export const COMPANY = {
  name: 'Digisquares',
  legalName: 'Digisquares Technologies Private Limited',
  founded: '2021-01-20',
  cin: 'U72900TZ2021PTC035409',
  email: 'contact@digisquares.com',
  address: {
    street: 'Diya Complex, Saravanampatti',
    city: 'Coimbatore',
    postcode: '641035',
    region: 'Tamil Nadu',
    country: 'India',
  },
};

export const DATASQUARES = 'https://datasquares.ai';

export const NAV = [
  { href: '/custom-ai-training/', label: 'Custom AI training' },
  { href: '/ai-agents/', label: 'AI agents' },
  { href: DATASQUARES, label: 'DataSquares', away: true },
  { href: '/company/', label: 'Company' },
];

export const LEGAL = [
  { href: '/legal/Terms/', label: 'Terms of use' },
  { href: '/legal/Privacy/', label: 'Privacy' },
  { href: '/legal/RefundPolicy/', label: 'Refunds' },
  { href: '/legal/CookiePolicy/', label: 'Cookies' },
  { href: '/legal/GDPR/', label: 'GDPR' },
];
