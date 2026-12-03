# @wy/popup-notifications

**English** | [Русский](./README.ru.md)

Notification stack for Angular built on the Angular CDK `Overlay` service and
`ComponentPortal`. It does **not** use `MatSnackBar`.

- `stack` and `center` presets.
- Queue with a visible-card limit (4 for stacks, 1 for the center preset).
- Per-type durations, manual dismiss, action buttons.
- Enter/leave animations with an `animationend` fallback.
- Backdrop for the center preset; clicking it closes the current notification.
- One CDK overlay per screen position, disposed as soon as the position is empty.
- Batched rendering through `queueMicrotask`.
- `visualViewport`-aware positioning for mobile browsers.
- `OnPush` components and BEM styles.
- No global notification stylesheet required.

## Requirements

| Dependency | Version |
| --- | --- |
| `@angular/core` | `^17.0.0` |
| `@angular/common` | `^17.0.0` |
| `@angular/cdk` | `^17.0.0` |
| `rxjs` | `~7.8.0` |

All of them are peer dependencies.

## Installation

```bash
npm install @wy/popup-notifications
```

Install the peer dependencies if your application does not have them yet:

```bash
npm install @angular/core @angular/common @angular/cdk rxjs
```

The library ships its own component styles. You do not need to add any
notification or backdrop rules to `styles.scss`.

## Quick start

`NotificationService` is provided in root, so no module import is required.

```ts
import { Component, inject } from '@angular/core';
import { NotificationService } from '@wy/popup-notifications';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <button type="button" (click)="notifications.success('Session saved')">
      Save
    </button>
  `,
})
export class AppComponent {
  public readonly notifications = inject(NotificationService);
}
```

### Legacy API

`PopupNotificationModule` and `PopupNotificationDirective` are kept for
backwards compatibility and are marked as deprecated. New code should use
`NotificationService`.

```ts
import { NgModule } from '@angular/core';
import { PopupNotificationModule } from '@wy/popup-notifications';

@NgModule({
  imports: [PopupNotificationModule],
})
export class AppModule {}
```

The directive can still be injected and called directly:

```ts
import { PopupNotificationDirective } from '@wy/popup-notifications';

export class LegacyExample {
  constructor(private readonly popup: PopupNotificationDirective) {}

  show(): void {
    this.popup.createNotification({ title: 'Saved', text: 'Changes applied' });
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

| Method | Description |
| --- | --- |
| `success` | Shows a success notification. |
| `error` | Shows an error notification. |
| `warning` | Shows a warning notification. |
| `info` | Shows an info notification. |
| `show` | Shows a notification from a plain object. Returns its id. |
| `dismiss` | Dismisses one notification by id. Without an id it dismisses the most recently added visible notification. |
| `dismissAll` | Dismisses visible and queued notifications. |

```ts
this.notifications.success('Session saved');

this.notifications.error(
  'The selected time is already booked',
  'Choose another time or room',
  { preset: 'center' },
);

this.notifications.success('Saved', undefined, {
  position: 'top-right',
  duration: 7000,
});

const id = this.notifications.info('Syncing…', undefined, { duration: 0 });
this.notifications.dismiss(id);
```

`show()` returns the id, which can be passed to `dismiss()`.

## Data and options

The object accepted by `show()`:

```ts
interface NotificationData extends NotificationOptions {
  title: string;
  description?: string;
  type?: 'success' | 'error' | 'warning' | 'info';
}
```

`type` defaults to `info`.

The third argument of `success()`, `error()`, `warning()` and `info()` accepts
`NotificationOptions`. The same options can be inlined into `show()`.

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

| Option | Default | Description |
| --- | --- | --- |
| `preset` | `stack` | Behaviour preset. |
| `position` | Preset position | Anchor. The preset still controls capacity and backdrop. |
| `duration` | Preset default | Lifetime in milliseconds. `0` keeps the notification until it is dismissed. |
| `dismissible` | `true` | Renders the 32×32 close button. |
| `actionLabel` | — | Label of the action button. The button is hidden when the label is empty. |
| `action` | — | Callback executed by the action button. The notification closes afterwards. |
| `closeLabel` | `Закрыть уведомление` | Accessible label of the close button. Override it to localize the UI. |

The action callback is also a good place to show a follow-up notification:

```ts
this.notifications.show({
  title: 'Booking cancelled',
  type: 'success',
  actionLabel: 'Undo',
  action: () => this.notifications.info('Cancellation reverted'),
});
```

### Legacy fields

`NotificationData` also accepts the old fields:

- `text` — mapped to `description`;
- `submitButton` — mapped to `actionLabel`;
- `cancelButton` — accepted for compatibility but not rendered.

## Presets

| | `stack` (default) | `center` |
| --- | --- | --- |
| Position | `bottom-right` | `center` |
| Visible cards | up to 4 | 1 |
| Default duration | success: 3000 ms; error / warning / info: 5000 ms | `0` (manual close) |
| Dismissible | `true` | `true` |
| Backdrop | no | yes |
| Backdrop click | — | closes the current notification, then the next queued one is shown |
| `Escape` | — | closes the current notification |

Default type durations:

| Type | Duration |
| --- | --- |
| `success` | 3000 ms |
| `error` | 5000 ms |
| `warning` | 5000 ms |
| `info` | 5000 ms |

`position`, `duration`, `dismissible`, `actionLabel` and `action` can be
overridden through options. The preset still defines the visible-card limit and
whether a backdrop is used.

> One overlay is created per position. If notifications with different presets
> target the same position, the first notification that creates the overlay
> defines its capacity and backdrop.

## Queue and timers

- A new notification enters the queue and becomes visible when a slot is free.
- The duration timer starts only when the notification becomes visible.
- After `duration`, the card enters the `leaving` state.
- The card is removed from the state after the leave animation, or after a
  fallback timer if `animationend` never fires.
- The slot is freed only when the leaving card is removed; the next queued card
  is promoted immediately afterwards.
- Manual dismiss, action clicks and backdrop clicks follow the same path.
- A burst of 12 synchronous `show()` calls renders 4 cards and queues the
  remaining 8.
- Visible items are updated in a batched `queueMicrotask` pass, so a burst is
  rendered in one change detection cycle.
- The overlay is positioned immediately after `attach()`; there is no first
  frame in the top-left corner.
- Positions are recalculated on `window` and `visualViewport` resize/scroll.
- Overlays, timers and subscriptions are disposed when the service is destroyed.

## Styling

Styles are BEM and scoped to the `notification` and `notification-container`
blocks. `NotificationContainerComponent` uses `ViewEncapsulation.None` only to
reach the CDK backdrop and overlay pane; all of its selectors are BEM-prefixed.

No backdrop or notification rules are required in the global `styles.scss`.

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

The stack card is about 350 px wide; the center card is about 560 px. On
screens up to 599 px the width is `calc(100vw - 40px)` and padding, icon and
font sizes are reduced. Title-only cards get `notification--compact`.

The `notification-container__backdrop` class is applied through the CDK
`backdropClass` option and is styled in the container component SCSS.

## Accessibility

- Every card has `role="alert"`.
- The close button has an accessible label (`aria-label`). Override it with
  `closeLabel`.
- Buttons have a visible `:focus-visible` outline.
- `Escape` closes the current notification in the `center` preset.
- Clicking the backdrop closes the current notification in the `center` preset.
- `prefers-reduced-motion: reduce` shortens the CSS animations.

## Exports

Components:

- `NotificationComponent` — selector `wy-notification`; the card itself.
- `NotificationContainerComponent` — selector `wy-notification-container`; the
  stack and panel host. It is created by the service and is exported for
  advanced use.
- `PopupNotificationModule`, `PopupNotificationDirective` — legacy API.

Types and constants:

- `NotificationData`, `NotificationOptions`, `NotificationItem`;
- `NotificationType`, `NotificationPreset`, `NotificationPosition`,
  `NotificationState`;
- `MAX_STACK_SIZE`, `CENTER_MAX_VISIBLE`, `NOTIFICATION_PRESETS`,
  `NOTIFICATION_TYPE_DURATIONS`, `NOTIFICATION_LEAVE_DURATION`,
  `NOTIFICATION_LEAVE_FALLBACK`, `DEFAULT_CLOSE_LABEL`,
  `NotificationPresetConfig`.

## Development

The repository contains the library in `projects/wy-popup-notifications` and a
demo application in `src/app`.

```bash
npm install
npm start
npm run build
npm run build-lib
npm run lint
npx ng test wy-popup-notifications --watch=false
```

## Compatibility

- Angular 17;
- Angular CDK 17;
- RxJS 7.8;
- browser environment.
