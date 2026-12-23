# digisquares.com

The website of Digisquares Technologies Private Limited: static pages made with [Astro](https://astro.build), a web server, and one small service behind the contact form. No page needs a script to be read, and the site sets no cookies.

```bash
npm ci --ignore-scripts                    # the packages, exactly as in package-lock.json
npm run dev                                # http://localhost:4321, with every change at once
npm run build && npm run preview           # the finished site at http://127.0.0.1:4321, with the forwarding of old addresses
npm ci --prefix form --ignore-scripts      # the one package of the form's service
npm test                                   # the form's service, and every old address
```

| Folder | What |
| --- | --- |
| `src/pages` | the pages |
| `src/legal` | the legal texts; a page exists as soon as its text does |
| `legal-drafts` | drafts of those texts, not part of the site |
| `src/lib/site.ts` | the facts about the company, once, for every page |
| `form` | the service that takes the contact form: it keeps every enquiry, then sends it by email until it has arrived |
| `nginx` | the web server's set-up, and `old-addresses.map`, where each address of the old site leads |
| `scripts/check-old-addresses.mjs` | asks every old address and shows where it lands |
| `deploy` | how it gets to the server |

The addresses of the legal pages keep their capitals (`/legal/Terms/`, `/legal/Privacy/`, `/legal/RefundPolicy/`, `/legal/CookiePolicy/`, `/legal/GDPR/`): others point to them.
