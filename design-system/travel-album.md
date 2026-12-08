# Travel Album — UI/UX decisions

This project is a bilingual personal travel photo journal using Vue 3. Preserve its warm paper background, forest green actions, serif Chinese headings, and restrained terracotta accents.

## Research applied

UI UX Pro Max searches: `travel photography journal editorial --design-system`, `editorial minimal photography --domain style`, `photography --domain product`, `touch target size --domain ux`, and `reactive state accessibility --stack vue`.

The photography result supports image-led storytelling and a restrained grid. We use those principles with the established palette. The generated black portfolio palette and animation-heavy suggestions are recommendations, not requirements; they do not fit the existing personal journal as well as warm paper and subtle transitions.

## Layout

- A split introduction pairs readable copy with a responsive photo and the most recent journey.
- The latest journey uses travel date, then creation date as fallback.
- A one-journey collection uses a landscape card so a small collection still feels complete.
- Filter controls have visible labels. Keep year choices available through wrapping.
- Search changes announce a complete result count without moving focus.
- On phones, a labeled navigation disclosure replaces compressed icon-only actions.

## Shared rules

- Body text: 16px baseline, line-height 1.65–1.9. Supporting text at least 12px.
- Meaningful secondary text must meet 4.5:1 against its surface.
- Aim for 44px action targets with space between adjacent actions.
- Input borders use a stronger semantic control-border token.
- Use responsive Cloudinary image widths and reserved aspect ratios.
- Failed images keep the layout and show a clear fallback.
- Preserve native dialog focus management, keyboard navigation and Escape.
- Chinese IME confirmation must not submit caption edits.
- Respect reduced motion. No scroll hijacking, autoplay, or decorative animation library.

## Validation

Verify home, details, login and native dialogs at 375, 768, 1024 and 1440px, phone landscape, enlarged text and reduced motion. Use mocked API data for mutation checks. Verify search/filter reset focus, menu expansion/Escape, image fallbacks, password visibility, caption IME input and lightbox loading.
