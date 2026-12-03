import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationService } from '@wy/popup-notifications';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  public readonly notifications = inject(NotificationService);

  public readonly handleUndo = (): void => {
    this.notifications.info('Действие отменено');
  };

  public showMany(): void {
    for (let index = 1; index <= 12; index += 1) {
      this.notifications.success(
        `Уведомление ${index}`,
        index % 2 === 0
          ? 'Описание для проверки очереди и высоты карточки'
          : undefined,
      );
    }
  }

  public showCenterQueue(): void {
    this.notifications.error(
      'Указанное время в зале уже занято',
      'Закройте уведомление кликом по затемнению',
      { preset: 'center' },
    );
    this.notifications.success(
      'Следующее из очереди',
      'Появится после закрытия первого',
      { preset: 'center' },
    );
    this.notifications.info(
      'И ещё одно',
      'Очередь центральных уведомлений',
      { preset: 'center' },
    );
  }
}
