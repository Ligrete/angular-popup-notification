# wy popup notifications

[English](./README.md) | **Русский**

Демо-воркспейс для Angular-библиотеки `@wy/popup-notifications`, построенной на
CDK `Overlay` + `ComponentPortal`.

## Документация библиотеки

- [English](projects/wy-popup-notifications/README.md)
- [Русский](projects/wy-popup-notifications/README.ru.md)

## Структура проекта

- `projects/wy-popup-notifications` — библиотека;
- `src/app` — демо-приложение со стеком, центром, очередью, кнопкой действия и
  примером `dismissible: false`.

## Разработка

```bash
npm install
npm start
```

Демо доступно по адресу `http://localhost:4200/`.

```bash
npm run build
npm run build-lib
npm run lint
npx ng test wy-popup-notifications --watch=false
```

Karma-конфигурация в репозитории запускает headless Chrome с флагами
`--no-sandbox`, поэтому тесты работают и в контейнерах/CI.
