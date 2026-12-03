# @wy/popup-notifications

[English](./README.md) | **Русский**

Стек уведомлений для Angular на CDK `Overlay` + `ComponentPortal`. Без
`MatSnackBar`.

- Пресеты `stack` и `center`.
- Очередь с лимитом видимых карточек (4 для стека, 1 для центрального пресета).
- Длительность по типу уведомления, ручное закрытие, кнопка действия.
- Анимации появления и исчезновения с резервным таймером, если `animationend` не
  сработал.
- Затемнение фона для центрального пресета; клик по нему закрывает текущее
  уведомление.
- Один CDK overlay на каждую позицию; overlay удаляется, когда позиция пуста.
- Батчинг обновлений через `queueMicrotask`.
- Позиционирование с учётом `visualViewport` для мобильных браузеров.
- Компоненты с `OnPush` и BEM-стилями.
- Глобальные стили для уведомлений не нужны.

## Требования

| Зависимость | Версия |
| --- | --- |
| `@angular/core` | `^17.0.0` |
| `@angular/common` | `^17.0.0` |
| `@angular/cdk` | `^17.0.0` |
| `rxjs` | `~7.8.0` |

Все они являются peer-зависимостями.

## Установка

```bash
npm install @wy/popup-notifications
```

Если в приложении ещё нет peer-зависимостей:

```bash
npm install @angular/core @angular/common @angular/cdk rxjs
```

Библиотека поставляет собственные стили компонентов. Добавлять правила для
уведомлений или затемнения в `styles.scss` не нужно.

## Быстрый старт

`NotificationService` предоставляется в root, поэтому импортировать модуль не
требуется.

```ts
import { Component, inject } from '@angular/core';
import { NotificationService } from '@wy/popup-notifications';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <button type="button" (click)="notifications.success('Сеанс сохранён')">
      Сохранить
    </button>
  `,
})
export class AppComponent {
  public readonly notifications = inject(NotificationService);
}
```

### Старое API

`PopupNotificationModule` и `PopupNotificationDirective` сохранены для обратной
совместимости и помечены как устаревшие. Новый код должен использовать
`NotificationService`.

```ts
import { NgModule } from '@angular/core';
import { PopupNotificationModule } from '@wy/popup-notifications';

@NgModule({
  imports: [PopupNotificationModule],
})
export class AppModule {}
```

Директиву по-прежнему можно внедрить и вызвать напрямую:

```ts
import { PopupNotificationDirective } from '@wy/popup-notifications';

export class LegacyExample {
  constructor(private readonly popup: PopupNotificationDirective) {}

  show(): void {
    this.popup.createNotification({ title: 'Сохранено', text: 'Изменения применены' });
  }
}
```

## API

```ts
success(title: string, description?: string, options?: NotificationOptions): number;
error(title: string, description?: string, options?: NotificationOptions): number;
warning(title: string, description?: string, options?: NotificationOptions): number;
info(title: string, description?: string, options?: NotificationOptions): number;

show(data: NotificationData): number;
dismiss(id?: number): void;
dismissAll(): void;
```

| Метод | Описание |
| --- | --- |
| `success` | Показывает уведомление об успехе. |
| `error` | Показывает уведомление об ошибке. |
| `warning` | Показывает предупреждение. |
| `info` | Показывает информационное уведомление. |
| `show` | Показывает уведомление из объекта. Возвращает id. |
| `dismiss` | Закрывает уведомление по id. Без id закрывает последнее добавленное видимое уведомление. |
| `dismissAll` | Закрывает видимые и стоящие в очереди уведомления. |

```ts
this.notifications.success('Сеанс сохранён');

this.notifications.error(
  'Указанное время в зале уже занято',
  'Выберите другое время или зал',
  { preset: 'center' },
);

this.notifications.success('Сохранено', undefined, {
  position: 'top-right',
  duration: 7000,
});

const id = this.notifications.info('Синхронизация…', undefined, { duration: 0 });
this.notifications.dismiss(id);
```

`show()` возвращает id, который можно передать в `dismiss()`.

## Данные и опции

Объект, который принимает `show()`:

```ts
interface NotificationData extends NotificationOptions {
  title: string;
  description?: string;
  type?: 'success' | 'error' | 'warning' | 'info';
}
```

`type` по умолчанию — `info`.

Третий аргумент `success()`, `error()`, `warning()` и `info()` принимает
`NotificationOptions`. Те же опции можно передать прямо в `show()`.

```ts
interface NotificationOptions {
  preset?: 'stack' | 'center';
  position?: 'bottom-right' | 'top-right' | 'bottom-center' | 'top-center' | 'center';
  duration?: number;
  dismissible?: boolean;
  actionLabel?: string;
  action?: () => void;
  closeLabel?: string;
}
```

| Опция | По умолчанию | Описание |
| --- | --- | --- |
| `preset` | `stack` | Пресет поведения. |
| `position` | Позиция пресета | Точка привязки. Пресет по-прежнему задаёт лимит карточек и затемнение. |
| `duration` | Значение пресета | Время жизни в миллисекундах. `0` — уведомление висит до ручного закрытия. |
| `dismissible` | `true` | Показывает крестик 32×32. |
| `actionLabel` | — | Текст кнопки действия. Если строка пустая, кнопка не показывается. |
| `action` | — | Обработчик кнопки действия. После вызова уведомление закрывается. |
| `closeLabel` | `Закрыть уведомление` | Доступное имя крестика. Переопределите для локализации. |

В обработчике действия удобно показывать следующее уведомление:

```ts
this.notifications.show({
  title: 'Бронирование отменено',
  type: 'success',
  actionLabel: 'Вернуть',
  action: () => this.notifications.info('Бронирование восстановлено'),
});
```

### Старые поля

`NotificationData` также принимает старые поля:

- `text` — маппится в `description`;
- `submitButton` — маппится в `actionLabel`;
- `cancelButton` — принимается для совместимости, но не отображается.

## Пресеты

| | `stack` (по умолчанию) | `center` |
| --- | --- | --- |
| Позиция | `bottom-right` | `center` |
| Видимых карточек | до 4 | 1 |
| Длительность по умолчанию | success: 3000 мс; error / warning / info: 5000 мс | `0` (ручное закрытие) |
| `dismissible` | `true` | `true` |
| Затемнение | нет | да |
| Клик по затемнению | — | закрывает текущее уведомление, затем показывается следующее из очереди |
| `Escape` | — | закрывает текущее уведомление |

Длительность по типу:

| Тип | Длительность |
| --- | --- |
| `success` | 3000 мс |
| `error` | 5000 мс |
| `warning` | 5000 мс |
| `info` | 5000 мс |

Через опции можно переопределить `position`, `duration`, `dismissible`,
`actionLabel` и `action`. Пресет при этом продолжает задавать лимит видимых
карточек и наличие затемнения.

> На каждую позицию создаётся один overlay. Если уведомления с разными
> пресетами используют одну и ту же позицию, лимит и затемнение определяет
> первое уведомление, создавшее overlay.

## Очередь и таймеры

- Новое уведомление попадает в очередь и становится видимым, когда освобождается
  слот.
- Таймер длительности запускается только после того, как уведомление стало
  видимым.
- После истечения `duration` карточка переходит в состояние `leaving`.
- Карточка удаляется из состояния после анимации исчезновения или по резервному
  таймеру, если `animationend` не сработал.
- Слот освобождается только после удаления исчезающей карточки; следующее
  уведомление из очереди поднимается сразу после этого.
- Ручное закрытие, клик по кнопке действия и клик по затемнению работают по той
  же схеме.
- 12 синхронных вызовов `show()` дают 4 видимые карточки и 8 в очереди.
- Видимые элементы обновляются одним пакетом через `queueMicrotask`, поэтому
  серия вызовов отрисовывается за один цикл change detection.
- Overlay позиционируется сразу после `attach()` — первого кадра в левом верхнем
  углу нет.
- Позиция пересчитывается при resize/scroll окна и `visualViewport`.
- Overlay, таймеры и подписки очищаются при уничтожении сервиса.

## Стили

Стили написаны по БЭМ и ограничены блоками `notification` и
`notification-container`. `NotificationContainerComponent` использует
`ViewEncapsulation.None` только чтобы добраться до CDK backdrop и панели
overlay; все его селекторы имеют BEM-префикс.

Добавлять правила для затемнения или уведомлений в глобальный `styles.scss` не
нужно.

### `notification`

```
notification
notification--success
notification--error
notification--warning
notification--info
notification--compact
notification--leaving
notification__icon
notification__body
notification__title
notification__description
notification__action
notification__close
```

### `notification-container`

```
notification-container
notification-container--center
notification-container--bottom-right
notification-container--top-right
notification-container--bottom-center
notification-container--top-center
notification-container__stack
notification-container__stack--center
notification-container__panel
notification-container__panel--center
notification-container__backdrop
```

Карточка стека — около 350 px, центральная — около 560 px. На экранах до 599 px
ширина равна `calc(100vw - 40px)`, а отступы, иконки и шрифты уменьшены. Для
карточек только с заголовком добавляется `notification--compact`.

Класс `notification-container__backdrop` применяется через CDK-опцию
`backdropClass` и описан в SCSS компонента контейнера.

## Доступность

- У каждой карточки есть `role="alert"`.
- У крестика есть доступное имя (`aria-label`). Переопределяется через
  `closeLabel`.
- У кнопок есть видимый outline при `:focus-visible`.
- В пресете `center` клавиша `Escape` закрывает текущее уведомление.
- В пресете `center` клик по затемнению закрывает текущее уведомление.
- При `prefers-reduced-motion: reduce` CSS-анимации сокращаются.

## Экспорты

Компоненты:

- `NotificationComponent` — селектор `wy-notification`; сама карточка.
- `NotificationContainerComponent` — селектор `wy-notification-container`;
  контейнер стека и панели. Создаётся сервисом; экспортируется для продвинутого
  использования.
- `PopupNotificationModule`, `PopupNotificationDirective` — старое API.

Типы и константы:

- `NotificationData`, `NotificationOptions`, `NotificationItem`;
- `NotificationType`, `NotificationPreset`, `NotificationPosition`,
  `NotificationState`;
- `MAX_STACK_SIZE`, `CENTER_MAX_VISIBLE`, `NOTIFICATION_PRESETS`,
  `NOTIFICATION_TYPE_DURATIONS`, `NOTIFICATION_LEAVE_DURATION`,
  `NOTIFICATION_LEAVE_FALLBACK`, `DEFAULT_CLOSE_LABEL`,
  `NotificationPresetConfig`.

## Разработка

В репозитории есть библиотека в `projects/wy-popup-notifications` и демо в
`src/app`.

```bash
npm install
npm start
npm run build
npm run build-lib
npm run lint
npx ng test wy-popup-notifications --watch=false
```

## Совместимость

- Angular 17;
- Angular CDK 17;
- RxJS 7.8;
- браузерное окружение.
