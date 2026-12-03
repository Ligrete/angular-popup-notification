import { Directive } from '@angular/core';
import { NotificationData } from '../models/notification.model';
import { NotificationService } from '../services/notification.service';

/**
 * @deprecated Use `NotificationService` directly. This directive is kept for
 * backwards compatibility with the previous public API.
 */
@Directive({
  selector: '[libPopupNotification]',
  standalone: true,
})
export class PopupNotificationDirective {
  constructor(private readonly notificationService: NotificationService) {}

  public createNotification(item: NotificationData): number {
    return this.notificationService.show(item);
  }
}
