import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { StorageLocations } from './storage-locations';
import { StorageLocationsService } from './storage-locations-service';

@Component({
  selector: 'app-storage-locations-container',
  imports: [StorageLocations],
  template: `<app-storage-locations />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorageLocationsContainer {
  protected readonly service = inject(StorageLocationsService);
}
