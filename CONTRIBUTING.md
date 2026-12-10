# Contributing

## Setup

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm infra:up
pnpm db:migrate
pnpm dev
```

Node.js ≥ 22.12, pnpm 10 and Docker are required. Testcontainers tests are
skipped when `/var/run/docker.sock` is absent.

## Before opening a pull request

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

All four must pass. CI runs the same commands on every push to `main` and on
pull requests.

## Rules

- Keep the API ESM. Relative imports carry `.ts` extensions; the build rewrites
  them.
- Validate every external input with Zod. Shared request and response shapes
  belong in `packages/contracts`.
- Optional dependencies must degrade, not block boot.
- Do not commit `.env`, the generated Prisma client, `.next`, `dist` or
  `*.tsbuildinfo`.
- Do not add a second ORM, queue library or vector client.
- Chat goes through OpenCode Go; do not call model providers directly.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
`docs:`, `chore:`, `refactor:`, `style:`, `test:`. One commit, one meaningful
unit.

## License

By contributing you agree that your work is released under the MIT license in
[`LICENSE`](LICENSE).
