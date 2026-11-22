## Summary

<!-- What changed and why, in a few sentences. -->

## Checks

- [ ] `pnpm biome ci`, `pnpm tsc --noEmit`, `pnpm vitest run` and `pnpm build` pass locally
- [ ] `pnpm playwright test` passes when pages or locale handling changed
- [ ] The generated client is regenerated with `pnpm api:generate`, never edited by hand
- [ ] Every new user-facing string is in both message catalogues (vi and en)
- [ ] Documentation is updated in English and in Vietnamese where behaviour, setup or commands changed
- [ ] Every new dependency is pinned to an exact version, and its licence and name pass `scripts/check-packages.sh`
- [ ] No secrets, dotenv files or personal data are committed

## Notes for the reviewer

<!-- Anything that needs a decision: versions that differ from the plan, trade-offs, follow-ups. -->
