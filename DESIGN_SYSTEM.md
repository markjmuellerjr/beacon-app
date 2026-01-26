# Beacon Design System (Engineering Spec)

This design system defines visual tokens, components, and constraints for Beacon.
It prioritizes trust, clarity, accessibility, and safety over expressiveness.

This is not a marketing system. It is a civic reliability system.

## 1. Design principles (non-negotiable)

1. Clarity over decoration
2. Contrast over color variety
3. Consistency over flexibility
4. Safety over delight
5. Predictability over novelty

If a UI choice makes Beacon feel like a startup, social network, or campaign,
it is wrong.

## 2. Color tokens

Core palette:

- --color-midnight-navy: #0F1F2E
- --color-paper-white:  #F7F9FB
- --color-slate-ink:    #2A2E33
- --color-beacon-gold:  #F2B705
- --color-civic-teal:   #1F6F78

Usage rules:

- Midnight Navy is the default dark surface
- Paper White is the default light surface
- Beacon Gold is accent only (never large surfaces)
- Civic Teal is secondary, never primary
- No gradients
- No red except error states
- Never place gold on white without contrast testing

## 3. Semantic color mapping

- --surface-primary:   var(--color-midnight-navy)
- --surface-secondary: var(--color-paper-white)
- --text-primary-dark: var(--color-slate-ink)
- --text-primary-light: var(--color-paper-white)
- --text-muted: #6B7280
- --action-primary: var(--color-beacon-gold)
- --action-secondary: var(--color-civic-teal)
- --state-success: var(--color-civic-teal)
- --state-warning: var(--color-beacon-gold)
- --state-error:   #B42318

## 4. Typography system

Font requirements:

- Sans-serif
- Neutral, modern, non-playful
- High legibility at small sizes
- Supports accessibility

Type scale:

- --font-size-xs: 12px
- --font-size-sm: 14px
- --font-size-md: 16px
- --font-size-lg: 20px
- --font-size-xl: 24px
- --font-size-xxl: 32px

Rules:

- Body text defaults to 16px
- No decorative fonts
- No condensed fonts
- Uppercase reserved for labels and brand wordmark only
- Line height >= 1.5 for body text

## 5. Iconography

Beacon signal icon (canonical):

- One central dot
- Two inner arcs
- Two outer arcs
- Perfect symmetry (horizontal + vertical)
- No stroke variance
- No gradients
- No shadows or glow
- Scales cleanly down to 24px

Colors:

- Default: white icon on dark surface
- Accent: gold center dot allowed
- Never multicolor icons

## 6. App icon specification

Master asset:

- Size: 1024 x 1024
- Format: PNG
- Background: --color-midnight-navy
- Symbol: white arcs + gold center dot
- No transparency
- No rounded corners (platform applies them)

Safe area:

- Minimum 15 percent padding from edges
- Symbol must remain legible at 24px

## 7. Logo usage rules

Variants:

- App icon
- Stacked logo
- Horizontal logo

Prohibitions:

- No recoloring
- No gradients
- No drop shadows
- No stretching
- No embedding in shapes
- No opacity effects

Logos must always appear:

- On solid backgrounds
- With sufficient contrast
- With defined clear space

## 8. Spacing system

Base unit: 4px

- --space-1: 4px
- --space-2: 8px
- --space-3: 12px
- --space-4: 16px
- --space-5: 24px
- --space-6: 32px
- --space-7: 48px

Rules:

- No arbitrary spacing values
- Vertical rhythm matters more than density
- Breathing room increases trust

## 9. Components (behavioral expectations)

Buttons:

- Primary: solid gold background, dark text
- Secondary: outline or teal
- Disabled: reduced opacity, no color shift
- No animated bounce or motion flair

Forms:

- Clear labels (never placeholder-only)
- Errors appear inline, calmly
- No aggressive color or shaking animations

Alerts:

- Neutral tone
- Informational, not emotional
- Never alarming unless critical

## 10. Accessibility requirements

- WCAG AA minimum contrast
- Icons readable at 24px
- Touch targets >= 44px
- No color-only meaning
- Dark mode is first-class

## 11. Engineers must not add

- Gradients
- Decorative motion
- Floating shapes
- Soft shadows
- Startup-style microinteractions
- Gamification patterns

If it feels cool, question it.

## 12. Design system authority

This system:

- Overrides individual preferences
- Applies across web, mobile, and PWA
- Is enforced for consistency and trust

Any deviation requires:

1. Accessibility justification
2. Safety justification
3. Explicit approval

## Final note

Beacon's UI should feel like a reliable public institution, not a product
trying to impress. If a user is scared, stressed, or at risk, this system
must hold them steady.
