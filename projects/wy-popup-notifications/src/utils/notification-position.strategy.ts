import { OverlayRef, PositionStrategy } from '@angular/cdk/overlay';
import { NotificationPosition } from '../models/notification.model';

interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

/**
 * Overlay position strategy that anchors the overlay pane to the *visual*
 * viewport. On mobile browsers `visualViewport` shrinks when the address bar or
 * the virtual keyboard is shown; using the layout viewport alone would push the
 * stack out of the visible area.
 */
export class NotificationPositionStrategy implements PositionStrategy {
  private overlayRef: OverlayRef | null = null;

  constructor(
    private readonly position: NotificationPosition,
    private readonly document: Document,
  ) {}

  attach(overlayRef: OverlayRef): void {
    this.overlayRef = overlayRef;
  }

  apply(): void {
    const pane = this.overlayRef?.overlayElement;
    if (!pane) {
      return;
    }

    const viewport = this.getViewportRect();
    const { style } = pane;

    // Reset every property that can be set by a previous position so the strategy
    // is safe to re-apply on resize/scroll.
    style.position = 'fixed';
    style.margin = '0';
    style.transform = 'none';
    style.top = 'auto';
    style.right = 'auto';
    style.bottom = 'auto';
    style.left = 'auto';
    style.setProperty('--notification-viewport-width', `${viewport.width}px`);
    style.setProperty('--notification-viewport-height', `${viewport.height}px`);

    switch (this.position) {
      case 'top-right':
        style.top = `${viewport.top}px`;
        style.right = `${viewport.right}px`;
        break;
      case 'top-center':
        style.top = `${viewport.top}px`;
        style.left = `${viewport.left + viewport.width / 2}px`;
        style.transform = 'translateX(-50%)';
        break;
      case 'bottom-center':
        style.bottom = `${viewport.bottom}px`;
        style.left = `${viewport.left + viewport.width / 2}px`;
        style.transform = 'translateX(-50%)';
        break;
      case 'center':
        style.top = `${viewport.top + viewport.height / 2}px`;
        style.left = `${viewport.left + viewport.width / 2}px`;
        style.transform = 'translate(-50%, -50%)';
        break;
      case 'bottom-right':
      default:
        style.bottom = `${viewport.bottom}px`;
        style.right = `${viewport.right}px`;
        break;
    }
  }

  detach(): void {
    this.overlayRef = null;
  }

  dispose(): void {
    this.overlayRef = null;
  }

  private getViewportRect(): ViewportRect {
    const win = this.document.defaultView;
    const root = this.document.documentElement;
    const layoutWidth = root.clientWidth || win?.innerWidth || 0;
    const layoutHeight = root.clientHeight || win?.innerHeight || 0;
    const visual = win?.visualViewport;

    if (!visual) {
      return {
        left: 0,
        top: 0,
        width: layoutWidth,
        height: layoutHeight,
        right: 0,
        bottom: 0,
      };
    }

    const left = Math.max(0, visual.offsetLeft);
    const top = Math.max(0, visual.offsetTop);
    const width = Math.min(visual.width, Math.max(0, layoutWidth - left));
    const height = Math.min(visual.height, Math.max(0, layoutHeight - top));

    return {
      left,
      top,
      width,
      height,
      right: Math.max(0, layoutWidth - left - width),
      bottom: Math.max(0, layoutHeight - top - height),
    };
  }
}
