import { fakeAsync, flushMicrotasks, TestBed, tick } from '@angular/core/testing';
import { NotificationService } from './notification.service';

function getCards(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.notification'));
}

function getTitles(): string[] {
  return getCards().map((card) =>
    (card.querySelector('.notification__title')?.textContent ?? '').trim(),
  );
}

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [NotificationService],
    });

    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    service.ngOnDestroy();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((element) => element.remove());
  });

  it('renders at most four notifications and promotes the queue afterwards', fakeAsync(() => {
    const ids = Array.from({ length: 12 }, (_, index) =>
      service.success(`Title ${index + 1}`),
    );
    flushMicrotasks();

    expect(getTitles()).toEqual(['Title 1', 'Title 2', 'Title 3', 'Title 4']);
    expect(
      document.querySelectorAll('.notification-container--bottom-right'),
    ).toHaveSize(1);

    ids.slice(0, 4).forEach((id) => service.dismiss(id));
    flushMicrotasks();

    // The four cards are still on screen while their leave animation plays.
    expect(getTitles()).toHaveSize(4);
    expect(getCards().every((card) => card.classList.contains('notification--leaving'))).toBeTrue();

    tick(400);
    flushMicrotasks();

    expect(getTitles()).toEqual(['Title 5', 'Title 6', 'Title 7', 'Title 8']);

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('starts the duration timer only when a notification becomes visible', fakeAsync(() => {
    Array.from({ length: 5 }, (_, index) =>
      service.success(`Title ${index + 1}`),
    );
    flushMicrotasks();

    expect(getTitles()).toEqual(['Title 1', 'Title 2', 'Title 3', 'Title 4']);

    tick(2999);
    flushMicrotasks();
    expect(getCards().some((card) => card.classList.contains('notification--leaving'))).toBeFalse();

    tick(1);
    flushMicrotasks();
    expect(getTitles()).toHaveSize(4);
    expect(getTitles()).not.toContain('Title 5');

    tick(400);
    flushMicrotasks();
    expect(getTitles()).toEqual(['Title 5']);

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('removes queued notifications without showing them', fakeAsync(() => {
    const ids = Array.from({ length: 5 }, (_, index) =>
      service.success(`Title ${index + 1}`),
    );
    flushMicrotasks();

    service.dismiss(ids[4]);
    flushMicrotasks();

    tick(3100);
    flushMicrotasks();
    tick(400);
    flushMicrotasks();

    expect(getTitles()).toEqual([]);
    expect(document.querySelector('.notification-container')).toBeNull();

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('creates one overlay per position', fakeAsync(() => {
    service.info('Bottom 1');
    service.info('Bottom 2');
    service.info('Top 1', undefined, { position: 'top-right' });

    flushMicrotasks();

    expect(document.querySelectorAll('.notification-container')).toHaveSize(2);
    expect(
      document.querySelectorAll('.notification-container--bottom-right'),
    ).toHaveSize(1);
    expect(
      document.querySelectorAll('.notification-container--top-right'),
    ).toHaveSize(1);

    service.ngOnDestroy();
    flushMicrotasks();
    expect(document.querySelector('.notification-container')).toBeNull();
  }));

  it('uses the center preset: backdrop, one visible item and the next one in the queue', fakeAsync(() => {
    service.show({ title: 'First', type: 'error', preset: 'center' });
    service.show({ title: 'Second', type: 'success', preset: 'center' });
    flushMicrotasks();

    expect(getTitles()).toEqual(['First']);
    expect(
      document.querySelector('.notification-container--center'),
    ).not.toBeNull();

    const backdrop = document.querySelector<HTMLElement>(
      '.notification-container__backdrop',
    );
    expect(backdrop).not.toBeNull();

    backdrop?.click();
    flushMicrotasks();
    expect(getTitles()).toEqual(['First']);
    expect(
      getCards()[0].classList.contains('notification--leaving'),
    ).toBeTrue();

    tick(400);
    flushMicrotasks();
    expect(getTitles()).toEqual(['Second']);

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('applies center preset behaviour when only the position is overridden', fakeAsync(() => {
    service.show({
      title: 'Centered preset',
      type: 'success',
      preset: 'center',
      position: 'top-right',
    });
    service.show({
      title: 'Queued centered preset',
      type: 'info',
      preset: 'center',
      position: 'top-right',
    });
    flushMicrotasks();

    expect(getTitles()).toEqual(['Centered preset']);
    expect(
      document.querySelector('.notification-container--top-right'),
    ).not.toBeNull();
    expect(
      document.querySelector('.notification-container--center'),
    ).toBeNull();
    expect(
      document.querySelector('.notification-container__backdrop'),
    ).not.toBeNull();

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('invokes the action callback and closes the notification', fakeAsync(() => {
    const action = jasmine.createSpy('action');
    service.show({
      title: 'Saved',
      description: 'You can undo this',
      type: 'success',
      actionLabel: 'Undo',
      action,
    });
    flushMicrotasks();

    const button = document.querySelector<HTMLButtonElement>(
      '.notification__action',
    );
    expect(button?.textContent?.trim()).toBe('Undo');

    button?.click();
    flushMicrotasks();

    expect(action).toHaveBeenCalledTimes(1);
    expect(
      getCards()[0].classList.contains('notification--leaving'),
    ).toBeTrue();

    tick(400);
    flushMicrotasks();
    expect(getTitles()).toEqual([]);
    expect(document.querySelector('.notification-container')).toBeNull();

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('applies position and duration overrides', fakeAsync(() => {
    service.success('Сохранено', undefined, {
      position: 'top-right',
      duration: 7000,
    });
    flushMicrotasks();

    const overlayPane = document.querySelector<HTMLElement>(
      '.notification-container__panel',
    );
    expect(overlayPane?.style.position).toBe('fixed');
    expect(overlayPane?.style.top).toBe('0px');
    expect(
      document.querySelector('.notification-container--top-right'),
    ).not.toBeNull();

    tick(6999);
    flushMicrotasks();
    expect(getTitles()).toEqual(['Сохранено']);

    tick(1);
    flushMicrotasks();
    expect(
      getCards()[0].classList.contains('notification--leaving'),
    ).toBeTrue();

    service.ngOnDestroy();
    flushMicrotasks();
  }));

  it('applies the default durations per type for the stack preset', fakeAsync(() => {
    service.success('Success');
    service.error('Error');
    service.warning('Warning');
    service.info('Info');
    flushMicrotasks();

    tick(2999);
    flushMicrotasks();
    expect(getCards().some((card) => card.classList.contains('notification--leaving'))).toBeFalse();

    tick(1);
    flushMicrotasks();
    expect(getTitles()).toEqual(['Success', 'Error', 'Warning', 'Info']);
    expect(
      getCards()[0].classList.contains('notification--leaving'),
    ).toBeTrue();
    expect(
      getCards().slice(1).some((card) => card.classList.contains('notification--leaving')),
    ).toBeFalse();

    service.ngOnDestroy();
    flushMicrotasks();
  }));
});
