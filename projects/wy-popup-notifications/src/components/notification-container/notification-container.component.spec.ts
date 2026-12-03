import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationItem } from '../../models/notification.model';
import { NotificationContainerComponent } from './notification-container.component';

function createItem(
  id: number,
  overrides: Partial<NotificationItem> = {},
): NotificationItem {
  return {
    id,
    type: 'info',
    preset: 'stack',
    position: 'bottom-right',
    title: `Title ${id}`,
    duration: 3000,
    dismissible: true,
    closeLabel: 'Закрыть уведомление',
    state: 'visible',
    createdAt: Date.now(),
    ...overrides,
  };
}

describe('NotificationContainerComponent', () => {
  let fixture: ComponentFixture<NotificationContainerComponent>;
  let component: NotificationContainerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotificationContainerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationContainerComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('renders the position modifier and all visible notifications', () => {
    fixture.componentRef.setInput('position', 'bottom-right');
    fixture.componentRef.setInput('items', [
      createItem(1),
      createItem(2, { type: 'success' }),
    ]);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector(
      '.notification-container',
    ) as HTMLElement;
    expect(container.classList).toContain(
      'notification-container--bottom-right',
    );
    expect(
      fixture.nativeElement.querySelectorAll('.notification'),
    ).toHaveSize(2);
  });

  it('adds the center modifiers when the center preset is used', () => {
    fixture.componentRef.setInput('position', 'center');
    fixture.componentRef.setInput('isCenter', true);
    fixture.componentRef.setInput('items', [createItem(1)]);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector(
      '.notification-container',
    ) as HTMLElement;
    expect(container.classList).toContain('notification-container--center');
    expect(
      fixture.nativeElement.querySelector(
        '.notification-container__stack--center',
      ),
    ).not.toBeNull();
  });

  it('re-emits events from child notifications', () => {
    fixture.componentRef.setInput('position', 'bottom-right');
    fixture.componentRef.setInput('items', [createItem(5)]);
    fixture.detectChanges();

    let closedId: number | undefined;
    component.closeRequested.subscribe((id) => (closedId = id));

    const button = fixture.nativeElement.querySelector(
      '.notification__close',
    ) as HTMLButtonElement;
    button.click();

    expect(closedId).toBe(5);
  });
});
