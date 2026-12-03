import { DOCUMENT } from '@angular/common';
import {
  ComponentRef,
  Inject,
  Injectable,
  OnDestroy,
} from '@angular/core';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';
import { NotificationContainerComponent } from '../components/notification-container/notification-container.component';
import {
  DEFAULT_CLOSE_LABEL,
  NOTIFICATION_LEAVE_FALLBACK,
  NOTIFICATION_PRESETS,
  NOTIFICATION_TYPE_DURATIONS,
} from '../constants/notifications-preset.const';
import {
  NotificationData,
  NotificationItem,
  NotificationOptions,
  NotificationPosition,
  NotificationPreset,
  NotificationType,
} from '../models/notification.model';
import { NotificationPositionStrategy } from '../utils/notification-position.strategy';

interface NotificationGroup {
  readonly position: NotificationPosition;
  readonly preset: NotificationPreset;
  readonly isCenter: boolean;
  readonly maxVisible: number;
  overlayRef: OverlayRef | null;
  componentRef: ComponentRef<NotificationContainerComponent> | null;
  readonly subscriptions: Subscription;
  readonly visible: NotificationItem[];
  readonly queue: NotificationItem[];
}

/**
 * Notification service built on top of the Angular CDK overlay.
 *
 * One overlay is created per screen position. Visible notifications are limited
 * (4 for stacks, 1 for the centered preset), the rest wait in a queue and are
 * promoted as soon as a slot becomes free.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly groups = new Map<NotificationPosition, NotificationGroup>();
  private readonly positionsById = new Map<number, NotificationPosition>();
  private readonly durationTimers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly leaveTimers = new Map<number, ReturnType<typeof setTimeout>>();

  private nextId = 0;
  private renderScheduled = false;
  private viewportListenersAttached = false;

  constructor(
    private readonly overlay: Overlay,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  /** Shows a success notification. */
  public success(
    title: string,
    description?: string,
    options?: NotificationOptions,
  ): number {
    return this.show({ ...options, title, description, type: 'success' });
  }

  /** Shows an error notification. */
  public error(
    title: string,
    description?: string,
    options?: NotificationOptions,
  ): number {
    return this.show({ ...options, title, description, type: 'error' });
  }

  /** Shows a warning notification. */
  public warning(
    title: string,
    description?: string,
    options?: NotificationOptions,
  ): number {
    return this.show({ ...options, title, description, type: 'warning' });
  }

  /** Shows an info notification. */
  public info(
    title: string,
    description?: string,
    options?: NotificationOptions,
  ): number {
    return this.show({ ...options, title, description, type: 'info' });
  }

  /**
   * Shows a notification described by a plain object.
   *
   * @returns Identifier that can be passed to `dismiss()`.
   */
  public show(data: NotificationData): number {
    const item = this.resolve(data);

    this.positionsById.set(item.id, item.position);

    const group = this.getOrCreateGroup(item);
    group.queue.push(item);
    this.promote(group);
    this.scheduleRender();

    return item.id;
  }

  /**
   * Dismisses a single notification. Queued notifications are removed without
   * animation, visible ones first play the leave animation.
   *
   * When no id is passed, the most recently added visible notification is dismissed.
   */
  public dismiss(id?: number): void {
    if (id === undefined) {
      const latest = this.findLatestVisible();
      if (latest) {
        this.beginLeave(latest.id);
      }
      return;
    }

    const group = this.findGroupById(id);
    if (!group) {
      return;
    }

    const visibleIndex = group.visible.findIndex((item) => item.id === id);
    if (visibleIndex !== -1) {
      this.beginLeave(id);
      return;
    }

    const queueIndex = group.queue.findIndex((item) => item.id === id);
    if (queueIndex !== -1) {
      group.queue.splice(queueIndex, 1);
      this.cleanupItem(id);
    }
  }

  /** Dismisses every notification (visible and queued). */
  public dismissAll(): void {
    for (const group of this.groups.values()) {
      for (const item of [...group.queue]) {
        this.cleanupItem(item.id);
      }
      group.queue.length = 0;

      for (const item of [...group.visible]) {
        if (item.state === 'visible') {
          this.beginLeave(item.id);
        }
      }
    }
  }

  public ngOnDestroy(): void {
    this.removeViewportListeners();

    for (const group of [...this.groups.values()]) {
      this.disposeGroup(group);
    }

    this.groups.clear();
    this.positionsById.clear();
    this.durationTimers.clear();
    this.leaveTimers.clear();
  }

  private resolve(data: NotificationData): NotificationItem {
    const preset: NotificationPreset = data.preset ?? 'stack';
    const type: NotificationType = data.type ?? 'info';
    const presetConfig = NOTIFICATION_PRESETS[preset];
    const presetDuration =
      preset === 'center'
        ? presetConfig.duration
        : NOTIFICATION_TYPE_DURATIONS[type];
    const duration = data.duration ?? presetDuration;

    return {
      id: ++this.nextId,
      type,
      preset,
      position: data.position ?? presetConfig.position,
      title: data.title,
      description: data.description ?? data.text,
      duration: Number.isFinite(duration) ? Math.max(0, duration) : presetDuration,
      dismissible: data.dismissible ?? presetConfig.dismissible,
      actionLabel: data.actionLabel ?? data.submitButton,
      action: data.action,
      closeLabel: data.closeLabel ?? DEFAULT_CLOSE_LABEL,
      state: 'queued',
      createdAt: data.createdAt ?? Date.now(),
    };
  }

  private getOrCreateGroup(item: NotificationItem): NotificationGroup {
    const { position, preset } = item;
    const existing = this.groups.get(position);
    if (existing) {
      return existing;
    }

    // One overlay per position. The preset of the notification that creates the
    // overlay defines its backdrop and visible capacity.
    const isCenter = preset === 'center';
    const overlayRef = this.overlay.create({
      positionStrategy: new NotificationPositionStrategy(position, this.document),
      hasBackdrop: isCenter,
      backdropClass: 'notification-container__backdrop',
      panelClass: isCenter
        ? ['notification-container__panel', 'notification-container__panel--center']
        : ['notification-container__panel'],
      scrollStrategy: this.overlay.scrollStrategies.noop(),
      disposeOnNavigation: false,
    });

    const componentRef = overlayRef.attach(
      new ComponentPortal(NotificationContainerComponent),
    );
    // The overlay pane is attached at the top-left corner by default. Position it
    // before the browser has a chance to paint the first frame.
    overlayRef.updatePosition();
    overlayRef.overlayElement.style.pointerEvents = 'none';

    componentRef.setInput('position', position);
    componentRef.setInput('isCenter', isCenter);
    componentRef.setInput('items', []);

    const subscriptions = new Subscription();
    subscriptions.add(
      componentRef.instance.closeRequested.subscribe((id) => this.dismiss(id)),
    );
    subscriptions.add(
      componentRef.instance.actionRequested.subscribe((id) =>
        this.triggerAction(id),
      ),
    );
    subscriptions.add(
      componentRef.instance.leaveFinished.subscribe((id) => this.remove(id)),
    );
    subscriptions.add(
      overlayRef.backdropClick().subscribe(() => this.dismissTopmost(position)),
    );
    if (isCenter) {
      subscriptions.add(
        overlayRef.keydownEvents().subscribe((event) => {
          if (event.key === 'Escape') {
            this.dismissTopmost(position);
          }
        }),
      );
    }

    const group: NotificationGroup = {
      position,
      preset,
      isCenter,
      maxVisible: NOTIFICATION_PRESETS[preset].maxVisible,
      overlayRef,
      componentRef,
      subscriptions,
      visible: [],
      queue: [],
    };

    this.groups.set(position, group);
    this.ensureViewportListeners();

    return group;
  }

  private promote(group: NotificationGroup): void {
    while (
      group.queue.length > 0 &&
      group.visible.length < group.maxVisible
    ) {
      const queued = group.queue.shift();
      if (!queued) {
        break;
      }

      const item: NotificationItem = { ...queued, state: 'visible' };
      group.visible.push(item);
      this.startDurationTimer(item);
    }
  }

  private startDurationTimer(item: NotificationItem): void {
    if (item.duration <= 0) {
      return;
    }

    this.clearDurationTimer(item.id);
    const timer = setTimeout(() => {
      this.durationTimers.delete(item.id);
      this.beginLeave(item.id);
    }, item.duration);
    this.durationTimers.set(item.id, timer);
  }

  private beginLeave(id: number): void {
    const group = this.findGroupById(id);
    if (!group) {
      return;
    }

    const index = group.visible.findIndex((item) => item.id === id);
    if (index === -1 || group.visible[index].state !== 'visible') {
      return;
    }

    this.clearDurationTimer(id);
    group.visible[index] = { ...group.visible[index], state: 'leaving' };

    // `animationend` normally removes the item from the state earlier; this is
    // the fallback for browsers/settings where the event never arrives.
    const timer = setTimeout(() => {
      this.leaveTimers.delete(id);
      this.remove(id);
    }, NOTIFICATION_LEAVE_FALLBACK);
    this.leaveTimers.set(id, timer);

    this.scheduleRender();
  }

  /**
   * Removes an item from the state. Called by the leave animation (through the
   * component output) or by the leave fallback timer.
   */
  private remove(id: number): void {
    const group = this.findGroupById(id);
    if (!group) {
      return;
    }

    const visibleIndex = group.visible.findIndex((item) => item.id === id);
    if (visibleIndex === -1) {
      const queueIndex = group.queue.findIndex((item) => item.id === id);
      if (queueIndex !== -1) {
        group.queue.splice(queueIndex, 1);
      }
      this.cleanupItem(id);
      return;
    }

    group.visible.splice(visibleIndex, 1);
    this.cleanupItem(id);
    this.promote(group);

    if (group.visible.length === 0 && group.queue.length === 0) {
      this.disposeGroup(group);
    } else {
      this.scheduleRender();
    }
  }

  private triggerAction(id: number): void {
    const group = this.findGroupById(id);
    const item = group?.visible.find((notification) => notification.id === id);
    if (!group || !item) {
      return;
    }

    try {
      item.action?.();
    } finally {
      this.beginLeave(id);
    }
  }

  private dismissTopmost(position: NotificationPosition): void {
    const group = this.groups.get(position);
    if (!group) {
      return;
    }

    const topmost = [...group.visible]
      .reverse()
      .find((item) => item.state === 'visible');

    if (topmost) {
      this.beginLeave(topmost.id);
    }
  }

  private findLatestVisible(): NotificationItem | undefined {
    let latest: NotificationItem | undefined;

    for (const group of this.groups.values()) {
      for (const item of group.visible) {
        if (item.state === 'visible' && (!latest || item.id > latest.id)) {
          latest = item;
        }
      }
    }

    return latest;
  }

  private findGroupById(id: number): NotificationGroup | undefined {
    const position = this.positionsById.get(id);
    return position ? this.groups.get(position) : undefined;
  }

  private scheduleRender(): void {
    if (this.renderScheduled) {
      return;
    }

    this.renderScheduled = true;
    // Batch all notifications created in the same tick into a single change
    // detection pass, so a burst of `show()` calls renders at once.
    queueMicrotask(() => {
      this.renderScheduled = false;
      this.render();
    });
  }

  private render(): void {
    for (const group of [...this.groups.values()]) {
      const componentRef = group.componentRef;
      const overlayRef = group.overlayRef;
      if (!componentRef || !overlayRef) {
        continue;
      }

      componentRef.setInput('items', group.visible.slice());
      componentRef.changeDetectorRef.markForCheck();
      componentRef.changeDetectorRef.detectChanges();
      overlayRef.updatePosition();
    }
  }

  private disposeGroup(group: NotificationGroup): void {
    if (this.groups.get(group.position) !== group) {
      return;
    }

    this.groups.delete(group.position);

    group.subscriptions.unsubscribe();

    for (const item of [...group.visible, ...group.queue]) {
      this.cleanupItem(item.id);
    }
    group.visible.length = 0;
    group.queue.length = 0;

    const overlayRef = group.overlayRef;
    group.overlayRef = null;
    group.componentRef = null;
    overlayRef?.dispose();

    if (this.groups.size === 0) {
      this.removeViewportListeners();
    }
  }

  private cleanupItem(id: number): void {
    this.clearDurationTimer(id);

    const leaveTimer = this.leaveTimers.get(id);
    if (leaveTimer !== undefined) {
      clearTimeout(leaveTimer);
      this.leaveTimers.delete(id);
    }

    this.positionsById.delete(id);
  }

  private clearDurationTimer(id: number): void {
    const timer = this.durationTimers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.durationTimers.delete(id);
    }
  }

  private readonly handleViewportChange = (): void => {
    for (const group of this.groups.values()) {
      group.overlayRef?.updatePosition();
    }
  };

  private ensureViewportListeners(): void {
    if (this.viewportListenersAttached) {
      return;
    }

    const win = this.document.defaultView;
    if (!win) {
      return;
    }

    win.addEventListener('resize', this.handleViewportChange, { passive: true });
    win.addEventListener('scroll', this.handleViewportChange, true);
    win.visualViewport?.addEventListener('resize', this.handleViewportChange, {
      passive: true,
    });
    win.visualViewport?.addEventListener('scroll', this.handleViewportChange, {
      passive: true,
    });

    this.viewportListenersAttached = true;
  }

  private removeViewportListeners(): void {
    if (!this.viewportListenersAttached) {
      return;
    }

    const win = this.document.defaultView;
    if (win) {
      win.removeEventListener('resize', this.handleViewportChange);
      win.removeEventListener('scroll', this.handleViewportChange, true);
      win.visualViewport?.removeEventListener(
        'resize',
        this.handleViewportChange,
      );
      win.visualViewport?.removeEventListener(
        'scroll',
        this.handleViewportChange,
      );
    }

    this.viewportListenersAttached = false;
  }
}
