/** Visual type of a notification. */
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

/** Behaviour preset. */
export type NotificationPreset = 'stack' | 'center';

/** Screen corner (or center) the notification overlay is anchored to. */
export type NotificationPosition =
  | 'bottom-right'
  | 'top-right'
  | 'bottom-center'
  | 'top-center'
  | 'center';

/** Internal lifecycle state of a notification. */
export type NotificationState = 'queued' | 'visible' | 'leaving';

/**
 * Options that can be passed as the third argument of `success/error/warning/info`
 * and can also be inlined into the object passed to `show()`.
 */
export interface NotificationOptions {
  /** `stack` (default) or `center`. */
  preset?: NotificationPreset;
  /** Overrides the position defined by the preset. */
  position?: NotificationPosition;
  /** Lifetime in milliseconds. `0` keeps the notification until it is dismissed. */
  duration?: number;
  /** Whether the close button is rendered. */
  dismissible?: boolean;
  /** Label of the action button. The button is hidden when the label is empty. */
  actionLabel?: string;
  /** Callback executed when the action button is clicked. The notification closes afterwards. */
  action?: () => void;
  /** Accessible label of the close button. */
  closeLabel?: string;
}

/**
 * Payload accepted by `NotificationService.show()`.
 *
 * The `text`, `submitButton` and `cancelButton` fields are kept for backwards
 * compatibility with the previous version of the library.
 */
export interface NotificationData extends NotificationOptions {
  title: string;
  description?: string;
  type?: NotificationType;
  /** @deprecated Use `description` instead. */
  text?: string;
  /** @deprecated Use `actionLabel` instead. */
  submitButton?: string;
  /** @deprecated The notification can be dismissed through the service. */
  cancelButton?: string;
  createdAt?: number;
  isHidden?: boolean;
  isExpanded?: boolean;
}

/** Fully resolved notification stored in the service state. */
export interface NotificationItem {
  id: number;
  type: NotificationType;
  preset: NotificationPreset;
  position: NotificationPosition;
  title: string;
  description?: string;
  duration: number;
  dismissible: boolean;
  actionLabel?: string;
  action?: () => void;
  closeLabel: string;
  state: NotificationState;
  createdAt: number;
}
