# yaroslavkostyk.space

Source of my portfolio site, https://yaroslavkostyk.space. Static HTML, CSS and vanilla JavaScript, no build step.

- `site/` is the folder that gets deployed (Netlify, `publish = "site"`).
- `site/subtitle-translator/uninstall/` is the uninstall page of my Chrome extension: its URL is hard-coded in the extension, keep it in every version.

## Branches

| Branch | What |
|---|---|
| `main` | the site that is live now (tag `v-current-2026-12-14`) |
| `variant/a-built-to-run` | redesign A |
| `variant/b-proof-terminal` | redesign B |
| `variant/c-signal-noise` | redesign C |

Rollback to the current site: `git checkout v-current-2026-12-14 -- site/`
