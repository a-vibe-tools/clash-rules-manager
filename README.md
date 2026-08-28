# Clash Rules Manager

[![Validate and deploy](https://github.com/a-vibe-tools/clash-rules-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/a-vibe-tools/clash-rules-manager/actions/workflows/ci.yml)

A React SPA for editing Clash rules and generating synchronized YAML.

## Features

- Supports `DOMAIN-KEYWORD`, `DOMAIN-SUFFIX`, `PROCESS-NAME`, and
  `PROCESS-NAME-REGEX` for `Proxies` and `DIRECT`.
- Synchronizes rule inputs and YAML, with import, sorting, formatting, copy,
  and paste actions.
- Persists configuration in `localStorage` and migrates the legacy format.
- Highlights YAML locally with Shiki.
- Installs as a PWA and works offline after the first load.

## Development

Requires [Vite+](https://viteplus.dev/), which manages the project's Node.js
and pnpm versions.

```bash
vp install
vp dev
vp check
vp test
vp build
vp preview
```

`vp check` covers formatting, linting, and type checking.

## YAML Output

```yaml
prepend:
  - 'DOMAIN-KEYWORD,chatgpt,Proxies'
  - 'DOMAIN-SUFFIX,example.com,DIRECT'
append: []
delete: []
```
