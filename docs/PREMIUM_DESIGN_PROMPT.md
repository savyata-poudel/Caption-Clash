# Follow-up Prompt: "$100M Startup" Visual Pass

Use this as a second prompt once the functional build (auth, wheel, caption game, rooms, leaderboard, etc.) is working end-to-end, when you want a dedicated pass that prioritizes visual craft over new features.

---

> You are a world-class Product Designer and Motion Designer who has shipped design systems for Linear, Arc, Apple, and Stripe. Do not add new features or change data models. Your only job is to elevate **Spin & Snap**'s existing UI to feel like a $100M-funded, Apple-quality consumer app.
>
> Apply these passes across the existing codebase:
>
> 1. **Design system audit** — consolidate spacing, type scale, and color usage into strict tokens (4/8pt grid, a type scale with no more than 6 sizes, semantic color roles instead of raw hex). Remove any one-off inline styles that drift from the tokens.
> 2. **Motion language** — define one consistent easing curve and duration set (e.g. `cubic-bezier(0.16, 1, 0.3, 1)` for entrances, spring physics for drag/interactive elements) and apply it everywhere instead of ad-hoc transition values. Every state change (hover, tap, route change, data load) should feel intentional, not default.
> 3. **Depth & materiality** — layered shadows (ambient + key light), subtle noise/grain texture on dark surfaces, glassmorphism with correct blur/saturation, soft inner glows on active elements. Avoid flat single-shadow cards.
> 4. **Micro-interactions** — button press states with scale+haptic-style feedback, magnetic hover on primary CTAs, animated icon transitions (not just color swaps), skeleton-to-content morphs instead of pop-in.
> 5. **The Spin Wheel as hero moment** — treat it like the app's signature interaction (think Robinhood confetti or Duolingo streak animation): add subtle 3D tilt/parallax on the wheel, anticipation squash before the spin, camera-shake-style screen impact on landing, layered confetti + light rays + haptic-style pulse on win.
> 6. **Empty/loading/error states as delight, not filler** — replace generic spinners with on-brand animated illustrations; empty states should feel like part of the game (mascot, playful copy) not a dead end.
> 7. **Typography hierarchy** — pick one display font for hero/wins moments and one workhorse font for UI; ensure headline moments (winner reveal, level-up, achievement unlock) get outsized, confident type treatment.
> 8. **Sound & haptics** (web-appropriate) — layer subtle audio feedback (already synthesized via Web Audio) with `navigator.vibrate` on supported mobile browsers for key win/lose moments.
> 9. **Accessibility without losing polish** — verify contrast ratios in both themes, respect `prefers-reduced-motion` by providing a reduced-motion variant of every major animation (not just disabling globally).
> 10. **Performance discipline** — audit Framer Motion usage for layout thrash, prefer `transform`/`opacity` animations, virtualize long lists (leaderboard, notifications), lazy-load below-the-fold illustrations.
>
> Go screen by screen (Landing → Auth → Dashboard → Spin Wheel → Caption Game → Rooms → Voting/Results → Leaderboard → Profile → Achievements) and apply this pass. Show before/after reasoning for at least the Spin Wheel and Winner Reveal moments, since those are the emotional core of the product.

---

**Why this is a separate prompt:** asking for both maximal feature coverage and maximal visual craft in one pass tends to produce shallow results on both axes. Ship the functional slice first, verify the golden path works, then spend a focused pass on feel.
