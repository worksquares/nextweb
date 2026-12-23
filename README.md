# digisquares.com

The website of Digisquares Technologies Private Limited.

A small static site made with [Astro](https://astro.build). Every page is a finished file: no page needs a script to be read, and the site sets no cookies.

```bash
npm install
npm run dev        # http://localhost:4321, with every change at once
npm run build      # the finished site, in dist/
npm run preview    # the finished site, at http://localhost:4321
```

## Where things are

| Folder | What |
| --- | --- |
| `src/pages` | one file for each page |
| `src/components` | the parts of the pages, each with its own styles |
| `src/lib/site.ts` | the facts about the company, once, for every page |
| `src/lib/papers.ts` | the forty papers of the first screen, and where each red square goes |
| `src/styles/site.css` | colours, type, buttons |
| `public` | files served as they are |

## The look, in five rules

1. Everything comes from the mark: squares inside squares, eight by eight. The mark itself never changes.
2. A black square is work that is done. A red square is a place where a person decides. Nothing else is red.
3. Corners are square. Text is 16 px or larger, with a contrast of at least 4.5 to 1.
4. There is a light and a dark version; the reader's device chooses.
5. Every example says that it is one, and its sums are right.

## Typeface

Anek Latin and Anek Tamil by [Ek Type](https://github.com/EkType/Anek), under the SIL Open Font License 1.1 (`public/fonts/OFL.txt`). The files hold the Latin letters of western Europe (weights 400 to 700, widths 100 to 112) and the few Tamil letters the pages use.
