# borrowedorange.github.io

Portfolio of Talak Patel, Web Frontend Engineer at Canonical, based in Nairobi.
Live at https://borrowedorange.github.io/

## The idea

The page is set like a measured technical drawing, and every dimension on it is
measured live in your browser:

- The name in the hero stretches from 62% to 125% width on load (Archivo's
  variable width axis) while a dimension line tracks its rendered width.
- **Measure** (in the header) overlays the 12-column grid and shows the size of
  anything you point at, tap or tab to, plus its spacing to its parent.
- The experience time scale is drawn to scale, with durations worked out from
  today's date.
- The footer's title block holds a bill of quantities for the page itself,
  read from the browser's Performance API.
- Two themes: Pencil (light) and Blueprint (dark). It follows the system
  setting until you choose one.

## Stack

Hand-written HTML, CSS and JavaScript. No framework, no build step, no trackers.

```
index.html          the page
404.html            shown by GitHub Pages for missing paths
css/style.css       all styles (tokens at the top)
js/script.js        all interaction, each feature in its own function
assets/fonts/       Archivo variable font (wdth + wght) and its licence
assets/images/      portrait (AVIF, WebP, JPEG) and the social preview image
assets/icons/       favicon and Apple touch icon
assets/Talak_Patel_CV.pdf
```

## Run it locally

Any static server works, for example:

```
python -m http.server 8000
```

then open http://localhost:8000.

## Editing notes

- Projects live in `index.html` under the Work section. JengaQS is the featured,
  latest project; Kinetic Claims follows; the client builds list comes after.
- The JengaQS walkthrough uses sample figures and is labelled as an illustration.
- The contact form posts to FormSubmit (`talakp39@gmail.com`). Without
  JavaScript it falls back to a normal form post.
- If you change the hero name, update `--fit` in `css/style.css`: it is the
  name's width in em at 125% width and 800 weight, so the name fills the column.

## Credits

Archivo by Omnibus-Type, under the SIL Open Font License 1.1
(`assets/fonts/OFL.txt`).
