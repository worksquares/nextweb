# How a page is put together

**The idea.** One cloth of small silk squares, golden in the light, petrol in the shade. Every page has a piece of its own of that cloth, and one real thing to look at. Between them: white, few words, hairlines.

**A page** is a file in `pages`, and begins like this:

```astro
<Base title="…" description="…">
  <Opening piece="agents" title="…" alt="what the picture shows">
    <p slot="lead">Two or three sentences.</p>
    <Something />            <!-- the page's own example; it stands half on the cloth -->
  </Opening>
  <section class="part in"> … </section>
  <section class="part mist"><div class="in"> … </div></section>
  <Talk title="…" />
</Base>
```

| Shared | What it is |
| --- | --- |
| `layouts/Base.astro` | head, menu, foot; `hidden` keeps a page out of the search engines |
| `lib/site.ts` | the facts about the company, the menu, the legal pages: change them here and nowhere else |
| `components/Logo.astro`, `logo/` | the logo, from these files everywhere, the icons too; 32 px high, the mark also at 16, 24 and 48 |
| `components/Opening.astro` | the opening of an inner page: words, a band of cloth, the example on it |
| `components/Cloth.astro` | one piece of the cloth: still first, then its film. `name` is the piece |
| `components/JobPage.astro` | a job of an agent, always told in the same order; the page brings its words and its example |
| `components/Steps.astro`, `Questions.astro`, `Talk.astro`, `Plain.astro`, `ContactForm.astro` | the four steps, questions and answers, the end of a page, a page with little to say, the form |
| `styles/site.css` | type, colours, and the few classes for all: `.in` (the measure), `.part`, `.mist`, `.more` (the distance under a heading), `.rows` (facts between hairlines), `.win` (a product window), `.ask` (what waits for a person), `.sq` (the sign), `.btn`, `.go`, `.ways`, `.note`, `.vh` |

**Rules of the look**

- Small squares are the only sign: petrol is done, copper (`.you`) is where a person decides, hollow (`.no`) is not known or not done. Copper means nothing else, and there are no icons beside them.
- A heading says something. What follows in `<span>` is its grey second half. No small label above a heading, no row of equal cards, no numbers that count up.
- `h1` once, weight 500; text 16 px and more; radius 4 px, windows 8 px; 4.5 to 1 for every word.
- Everything works without a script: choices are radio buttons, answers are `<details>`. The only script is the cloth's.
- Every figure that is made up is called an example on the page. Sums must be right.
- A new piece of cloth: add it to `scripts/cloth/pieces.js`; its stills go to `images/cloth`, its films to `films`. The still is the film's first picture. A film is one loop of 14 seconds, 60 pictures a second; every picture is the average of a dozen drawings and more (`frame()` in `scripts/cloth/weave.js`).
