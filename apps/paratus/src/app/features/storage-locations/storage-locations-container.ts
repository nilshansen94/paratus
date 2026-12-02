import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { StorageLocations } from './storage-locations';
import { StorageLocationsService } from './storage-locations-service';

@Component({
  selector: 'app-storage-locations-container',
  imports: [StorageLocations],
  template: `<app-storage-locations
    [locations]="service.locations()"
    [batches]="service.batches()"
    [loading]="service.loading()"
    (addLocation)="service.add($event)"
    (deleteLocation)="service.delete($event)"
    (back)="back()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorageLocationsContainer {
  protected readonly service = inject(StorageLocationsService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
