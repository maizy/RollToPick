# RollToPick

- Keep the interface, source comments and documentation in English.
- Serve the site directly from `docs/`. Use relative asset paths for GitHub Pages.
- Keep the site dependency-free and local. All randomness comes from user-entered physical rolls.
- Keep exact sampling, forecasts and permutation logic in `docs/math.mjs`. Use BigInt for all decisions affecting outcomes.
- Run `node --test` after changes. For UI work, serve `docs/` over HTTP and verify desktop and phone layouts, roll corrections, ordered pairs, both list modes, copying and local storage.
