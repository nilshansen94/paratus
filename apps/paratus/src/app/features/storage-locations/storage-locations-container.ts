import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { StorageLocations } from './storage-locations';
import { StorageLocationsService } from './storage-locations-service';

@Component({
  selector: 'app-storage-locations-container',
  imports: [StorageLocations],
  template: `<app-storage-locations (back)="back()" />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorageLocationsContainer {
  protected readonly service = inject(StorageLocationsService);
  private readonly router = inject(Router);

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
