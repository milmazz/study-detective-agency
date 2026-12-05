# App icon

`icon.svg` is the home-screen app's icon: a magnifying glass over Biscuit's
paw print, in base.css's ink, mustard, paper and red. The PNGs in
`public/app/` are rendered from it; after changing it, render them again
(`rsvg-convert` comes with Homebrew's `librsvg`):

```bash
cd public/app && for s in 180 192 512; do rsvg-convert -w $s -h $s ../../tools/app-icon/icon.svg -o icon-$s.png; done
```

```bash
sed 's|<rect width="1024" height="1024" fill="url(#bg)"/>|&<g transform="translate(102.4 102.4) scale(0.8)">|; s|</svg>|</g></svg>|' tools/app-icon/icon.svg | rsvg-convert -w 512 -h 512 -o public/app/icon-512-maskable.png
```

The second one is the maskable icon (Android and desktop Chrome crop it to a
circle or squircle): the same art shrunk into the middle 80%, on the full
background. iOS uses `icon-180.png` and rounds its corners itself.
