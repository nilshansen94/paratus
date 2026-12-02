import { TestBed } from '@angular/core/testing';
import { ToastController } from '@ionic/angular';
import { provideViewTesting } from '../../testing/providers';
import { NotificationService } from './notification-service';

describe('NotificationService', () => {
  it('shows a red toast with a close button', async () => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
    const toasts = TestBed.inject(ToastController);
    const present = vi.fn();
    const create = vi
      .spyOn(toasts, 'create')
      .mockResolvedValue({ present } as never);

    await TestBed.inject(NotificationService).error('errors.generic');

    const options = create.mock.calls[0][0];
    expect(options?.color).toBe('danger');
    expect(options?.buttons).toEqual([
      expect.objectContaining({ icon: 'close', role: 'cancel' }),
    ]);
    expect(present).toHaveBeenCalled();
  });
});
