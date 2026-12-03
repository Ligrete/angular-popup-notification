# wy popup notifications

**English** | [Русский](./README.ru.md)

Demo workspace for the `@wy/popup-notifications` Angular library built on CDK
`Overlay` + `ComponentPortal`.

## Library documentation

- [English](projects/wy-popup-notifications/README.md)
- [Русский](projects/wy-popup-notifications/README.ru.md)

## Project structure

- `projects/wy-popup-notifications` — the library;
- `src/app` — demo application with stack, center, queue, action and
  non-dismissible examples.

## Development

```bash
npm install
npm start
```

The demo is available at `http://localhost:4200/`.

```bash
npm run build
npm run build-lib
npm run lint
npx ng test wy-popup-notifications --watch=false
```

The Karma configuration in this repository uses headless Chrome with
`--no-sandbox` flags, so the tests can also run in containers and CI.
