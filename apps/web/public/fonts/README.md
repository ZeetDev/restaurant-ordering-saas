# Local interface fonts

These are unchanged WOFF2 font subsets already used by the app's Next.js development build. They are bundled locally so production builds no longer require a Google Fonts connection. `app/fonts.css` preserves their weights, Unicode coverage, fallback metrics and CSS variable names.

- DM Sans: Latin and Latin extended, variable weight 100–1000.
- Geist Mono: Latin, Latin extended, Cyrillic, Cyrillic extended, Vietnamese and symbols, variable weight 100–900.

Both families use the SIL Open Font License 1.1. Copyright notices and the full license text are included beside the fonts.

Upstream sources:

- https://github.com/googlefonts/dm-fonts
- https://github.com/vercel/geist-font
- https://raw.githubusercontent.com/google/fonts/main/ofl/dmsans/OFL.txt
- https://raw.githubusercontent.com/google/fonts/main/ofl/geistmono/OFL.txt
