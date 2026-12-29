# sparshmishra.com

My website. Every page is a Markdown file in `content/`, and a small program written in
[Blood](https://blood-lang.org) turns them into plain HTML in `docs/`, which GitHub Pages serves.

```sh
blood test               # check the generator
blood run --release      # rebuild docs/
python3 -m http.server -d docs   # look at it on http://localhost:8000
```

Needs Blood 0.0.26.

- `content/` holds the pages. A new file in `content/writing/` becomes a post;
  link it from `content/writing.md` and `content/index.md`.
- `icons/` holds one SVG per project, named after it: "Sticky notes" uses `sticky-notes.svg`.
- `static/` is copied as it is: styles, scripts, PDFs, and the font.
- `docs/` is rebuilt from scratch each time, so don't edit it by hand.

The font is [OpenMono Kinky](https://github.com/anomalyco/openmono), under the SIL Open Font License.
