import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationItem } from '../../models/notification.model';
import { NotificationComponent } from './notification.component';

function createItem(
  overrides: Partial<NotificationItem> = {},
): NotificationItem {
  return {
    id: 1,
    type: 'success',
    preset: 'stack',
    position: 'bottom-right',
    title: 'Сеанс сохранён',
    duration: 3000,
    dismissible: true,
    closeLabel: 'Закрыть уведомление',
    state: 'visible',
    createdAt: Date.now(),
    ...overrides,
  };
}

describe('NotificationComponent', () => {
  let fixture: ComponentFixture<NotificationComponent>;
  let component: NotificationComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotificationComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
  });

  function render(item: NotificationItem): HTMLElement {
    fixture.componentRef.setInput('notification', item);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector(
      '.notification',
    ) as HTMLElement;
  }

  it('renders an accessible card with the type class', () => {
    const card = render(createItem());

    expect(card).not.toBeNull();
    expect(card.getAttribute('role')).toBe('alert');
    expect(card.classList).toContain('notification--success');
    expect(
      card.querySelector('.notification__title')?.textContent?.trim(),
    ).toBe('Сеанс сохранён');
  });

  it('renders every notification type', () => {
    (['success', 'error', 'warning', 'info'] as const).forEach((type) => {
      const card = render(createItem({ type }));
      expect(card.classList).toContain(`notification--${type}`);
    });
  });

  it('marks title-only cards as compact and renders descriptions otherwise', () => {
    let card = render(createItem());
    expect(card.classList).toContain('notification--compact');
    expect(card.querySelector('.notification__description')).toBeNull();

    card = render(
      createItem({ description: 'Описание уведомления', title: 'Заголовок' }),
    );
    expect(card.classList).not.toContain('notification--compact');
    expect(
      card.querySelector('.notification__description')?.textContent?.trim(),
    ).toBe('Описание уведомления');
  });

  it('emits the notification id when the close button is clicked', () => {
    render(createItem({ id: 7 }));

    let closedId: number | undefined;
    component.closeRequested.subscribe((id) => (closedId = id));

    const button = fixture.nativeElement.querySelector(
      '.notification__close',
    ) as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Закрыть уведомление');

    button.click();

    expect(closedId).toBe(7);
  });

  it('hides the close button when the notification is not dismissible', () => {
    const card = render(createItem({ dismissible: false }));

    expect(card.querySelector('.notification__close')).toBeNull();
  });

  it('emits the action event when the action button is clicked', () => {
    render(createItem({ id: 9, actionLabel: 'Отменить' }));

    let actionId: number | undefined;
    component.actionRequested.subscribe((id) => (actionId = id));

    const button = fixture.nativeElement.querySelector(
      '.notification__action',
    ) as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('Отменить');

    button.click();

    expect(actionId).toBe(9);
  });

  it('applies the leaving class and reports the end of the leave animation', () => {
    const card = render(createItem({ state: 'leaving' }));

    expect(card.classList).toContain('notification--leaving');

    const finishedIds: number[] = [];
    component.leaveFinished.subscribe((id) => finishedIds.push(id));

    card.dispatchEvent(new Event('animationend', { bubbles: true }));

    expect(finishedIds).toEqual([1]);
  });

  it('ignores animationend events that do not belong to the leave animation', () => {
    const card = render(createItem());

    const finishedIds: number[] = [];
    component.leaveFinished.subscribe((id) => finishedIds.push(id));

    card.dispatchEvent(new Event('animationend', { bubbles: true }));

    expect(finishedIds).toEqual([]);
  });
});
