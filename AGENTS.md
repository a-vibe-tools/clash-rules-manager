# Project Guide

This is an installable React 19 TypeScript PWA built with Vite+, Tailwind CSS,
Shiki, and pnpm. It generates Clash rule YAML entirely in the browser.

## Commands

- Install: `vp install`
- Develop: `vp dev`
- Validate: `vp check`, `vp test`, `vp build`
- Preview: `vp preview`

`vp <name>` runs a Vite+ built-in command. Use `vp run <name>` only for a
`package.json` script or configured task. Always use the user-level pnpm store;
never create `.pnpm-store/` in the repository.

## Compatibility

- Preserve the YAML schema, rule ordering, supported rule types, and
  `Proxies`/`DIRECT` behavior.
- Keep invalid or incomplete YAML editable without replacing rule inputs.
- Preserve `clash-rules-config:v2` and legacy storage migration.
- Do not add routes, backend services, or redesign the UI unless requested.
- Perform browser verification only when explicitly requested.
