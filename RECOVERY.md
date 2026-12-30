# TechGnomo recovery candidate — 31 December 2026

This branch starts from the frozen **fellowship/v1-site** commit 15315736. The existing V1 and visual-direction prototype branches remain untouched. It is a review candidate, not a production deployment.

## What changed
- Use the graphite V2 direction, Instrument Sans/DM Mono, magenta accent, compatible peak mark and a purposeful product-first homepage.
- Keep the existing static site, routes, generated news/product catalogue, footer links, privacy page, scope checker and local-only ClearMoneyPath sketch.
- Build the ClearMoneyPath path as stage-aligned graphite-to-navy transition with eager stylesheets. No JavaScript is required for its colours or primary navigation.
- Retire the elapsed September launch promise in current copy. Update the dated teaser to acknowledge the target was missed; its permalink remains. Archive the unverified V1 shipping post in news-unpublished.json rather than claiming it went live. No launch date, store link or payment availability is invented.
- Keep the old CV unpublished. No resume PDFs are included. Existing public business contact and founder biography are retained.
- The renderer remains the source of generated HTML. Regenerate with python3 tools/render_site.py.

## Production
Do not merge or change Pages settings before visual and content approval. The current live page is still the old countdown hold. Confirm ClearMoneyPath's current availability before upgrading its status. A visual desktop/mobile review is required.

The old DESIGN.md and REVEAL.md are retained as historical documentation; this file describes the recovery candidate.
