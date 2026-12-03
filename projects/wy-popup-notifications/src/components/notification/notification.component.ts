import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { NotificationItem } from '../../models/notification.model';

@Component({
  selector: 'wy-notification',
  standalone: true,
  templateUrl: './notification.component.html',
  styleUrl: './notification.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) public notification!: NotificationItem;

  @Output() public readonly closeRequested = new EventEmitter<number>();
  @Output() public readonly actionRequested = new EventEmitter<number>();
  @Output() public readonly leaveFinished = new EventEmitter<number>();

  @ViewChild('card', { static: true })
  private card?: ElementRef<HTMLElement>;

  private resizeObserver?: ResizeObserver;
  private leaveReported = false;

  public ngAfterViewInit(): void {
    this.updateMeasuredHeight();

    if (typeof ResizeObserver === 'undefined' || !this.card) {
      return;
    }

    this.resizeObserver = new ResizeObserver(() => this.updateMeasuredHeight());
    this.resizeObserver.observe(this.card.nativeElement);
  }

  public ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
  }

  public get isCompact(): boolean {
    return !this.notification.description && !this.notification.actionLabel;
  }

  public requestClose(): void {
    if (!this.notification.dismissible) {
      return;
    }

    this.closeRequested.emit(this.notification.id);
  }

  public requestAction(): void {
    this.actionRequested.emit(this.notification.id);
  }

  public onAnimationEnd(event: AnimationEvent): void {
    if (this.notification.state !== 'leaving') {
      return;
    }

    // Ignore animation events bubbled from nested elements.
    if (this.card && event.target !== this.card.nativeElement) {
      return;
    }

    this.reportLeave();
  }

  private reportLeave(): void {
    if (this.leaveReported) {
      return;
    }

    this.leaveReported = true;
    this.leaveFinished.emit(this.notification.id);
  }

  private updateMeasuredHeight(): void {
    const element = this.card?.nativeElement;
    if (!element || this.notification?.state === 'leaving') {
      return;
    }

    element.style.setProperty(
      '--notification-height',
      `${element.offsetHeight}px`,
    );
  }
}
