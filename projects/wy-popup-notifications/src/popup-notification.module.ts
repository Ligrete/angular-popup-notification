import { NgModule } from '@angular/core';
import { PopupNotificationDirective } from './directives/popup-notification.directive';

@NgModule({
  imports: [PopupNotificationDirective],
  exports: [PopupNotificationDirective],
  providers: [PopupNotificationDirective],
})
export class PopupNotificationModule {}
