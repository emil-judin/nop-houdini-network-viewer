### Changed

- The link preview lockup (icon, name and tagline) is a bit smaller, so the tagline keeps the same distance from the spider web as on the README banner.

### Removed

- Unused NOP logo files: the icon pack in `design/nop-icon/pack/` (rounded, circle, white-web, white and dark variants and PNG sizes), its preview page `design/nop-icon/web.html`, `design/nop-icon/nop-icon.svg`, the unlinked `public/favicon-16x16.png` and `favicon-32x32.png`, and `scripts/build_nop_thicker_variants.py`. `scripts/build_nop_icon_pack.py` now writes only the used files (the cutout master, the website icons, the manifest and the Houdini shelf icon); the shipped icons are unchanged.
