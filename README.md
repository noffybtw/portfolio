# yaroslavkostyk.space

Source of my portfolio site, [yaroslavkostyk.space](https://yaroslavkostyk.space), in English and Czech, with a dark and a light theme.

A Python script makes 67 static pages from JSON texts and Jinja templates. The pages run on plain CSS and JavaScript, without a framework. The grains on the first screen are drawn with WebGL ([src/js/dust.js](src/js/dust.js)). Where there is no graphics card, the photo stays and the page works the same way.

## Folders

| Folder | What is in it |
|---|---|
| `content/` | all texts, both languages side by side; one file per project, its shape is described in [content/SCHEMA.md](content/SCHEMA.md) |
| `src/` | CSS and JavaScript, the build joins them into bundles |
| `netlify/` | two small functions: the numbers of the line with my agents' work, and the assistant that answers questions about me (Claude Haiku 5.5, only from the texts of the site) |
| `tools/build.py`, `tools/templates/` | the build |
| `tools/fonts.py` | cuts the fonts of `src/fonts/` to the letters and weights the pages use |
| `tools/check_*.py` | the checks |
| `site/` | the built site, Netlify serves this folder |

## Build

```
pip install jinja2 pillow
python3 tools/build.py --out /tmp/site
python3 -m http.server -d /tmp/site
```

The build stops when a text, a translation or a picture is missing.

## Checks

Before a version goes live, the checks open the pages in Chromium with Playwright, from 360 to 1920 px wide, in both themes and both languages. They press what can be pressed and measure overlaps, contrast and everything that moves. Most of them can also put a fault on the page on purpose, and then they have to find it.

## Uninstall page

`site/subtitle-translator/uninstall/` opens when somebody removes my Chrome extension. Its address is written into the extension, so this page stays in every version.
