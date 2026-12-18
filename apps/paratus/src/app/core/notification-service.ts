import { Service, Signal, effect, inject } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { TranslateService } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';

const ERROR_DURATION_MS = 6000;

/** Shows errors as dismissible red toasts. */
@Service()
export class NotificationService {
  private readonly toasts = inject(ToastController);
  private readonly translate = inject(TranslateService);

  constructor() {
    addIcons({ close });
  }

  /** @param key Translation key of the message. */
  async error(key: string): Promise<void> {
    const toast = await this.toasts.create({
      message: this.translate.instant(key),
      color: 'danger',
      position: 'top',
      duration: ERROR_DURATION_MS,
      buttons: [
        {
          icon: 'close',
          role: 'cancel',
          htmlAttributes: {
            'aria-label': this.translate.instant('common.close'),
          },
        },
      ],
    });
    await toast.present();
  }
}

/**
 * Forwards every non-null error key of a service to the error toast. Call in an injection context.
 * Services must reset the signal to `null` before reporting the same key again.
 */
export function notifyOnError(error: Signal<string | null>): void {
  const notifications = inject(NotificationService);
  effect(() => {
    const key = error();
    if (key !== null) {
      void notifications.error(key);
    }
  });
}
