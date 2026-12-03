import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostBinding,
  Input,
  Output,
  ViewEncapsulation,
} from '@angular/core';
import {
  NotificationItem,
  NotificationPosition,
} from '../../models/notification.model';
import { NotificationComponent } from '../notification/notification.component';

/**
 * Renders the visible notifications of a single screen position. The overlay
 * itself (backdrop, positioning, visibility) is managed by `NotificationService`.
 */
@Component({
  selector: 'wy-notification-container',
  standalone: true,
  imports: [CommonModule, NotificationComponent],
  templateUrl: './notification-container.component.html',
  styleUrl: './notification-container.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationContainerComponent {
  @HostBinding('style.display')
  public readonly hostDisplay = 'block';

  @Input({ required: true }) public position!: NotificationPosition;
  @Input() public isCenter = false;
  @Input() public items: NotificationItem[] = [];

  @Output() public readonly closeRequested = new EventEmitter<number>();
  @Output() public readonly actionRequested = new EventEmitter<number>();
  @Output() public readonly leaveFinished = new EventEmitter<number>();

  public get positionClass(): string {
    return `notification-container--${this.position}`;
  }

  public trackById(_index: number, item: NotificationItem): number {
    return item.id;
  }
}
