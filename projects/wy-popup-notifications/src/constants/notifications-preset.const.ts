import {
  NotificationPreset,
  NotificationPosition,
  NotificationType,
} from '../models/notification.model';

/** Maximum number of simultaneously visible notifications in the `stack` preset. */
export const MAX_STACK_SIZE = 4;

/** Maximum number of simultaneously visible notifications in the `center` preset. */
export const CENTER_MAX_VISIBLE = 1;

/** Duration of the leave animation declared in `notification.component.scss`. */
export const NOTIFICATION_LEAVE_DURATION = 220;

/**
 * Safety net used when `animationend` never fires (disabled animations,
 * element removed from the DOM, browser quirks, etc.).
 */
export const NOTIFICATION_LEAVE_FALLBACK = NOTIFICATION_LEAVE_DURATION + 120;

/** Default duration per notification type for the `stack` preset. */
export const NOTIFICATION_TYPE_DURATIONS: Record<NotificationType, number> = {
  success: 3000,
  error: 5000,
  warning: 5000,
  info: 5000,
};

export interface NotificationPresetConfig {
  position: NotificationPosition;
  duration: number;
  dismissible: boolean;
  maxVisible: number;
  hasBackdrop: boolean;
}

/** Defaults applied before per-call overrides. */
export const NOTIFICATION_PRESETS: Record<
  NotificationPreset,
  NotificationPresetConfig
> = {
  stack: {
    position: 'bottom-right',
    duration: 0,
    dismissible: true,
    maxVisible: MAX_STACK_SIZE,
    hasBackdrop: false,
  },
  center: {
    position: 'center',
    duration: 0,
    dismissible: true,
    maxVisible: CENTER_MAX_VISIBLE,
    hasBackdrop: true,
  },
};

/** Default accessible label of the close button. */
export const DEFAULT_CLOSE_LABEL = 'Закрыть уведомление';
