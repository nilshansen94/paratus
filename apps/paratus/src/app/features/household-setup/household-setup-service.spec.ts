import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SessionService } from '../../core/session-service';
import { HouseholdSetupService } from './household-setup-service';

const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const HOUSEHOLD = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f';
const me = {
  id: ID,
  displayName: 'Anna',
  householdId: HOUSEHOLD,
  role: 'admin',
};

describe('HouseholdSetupService', () => {
  let service: HouseholdSetupService;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HouseholdSetupService);
    controller = TestBed.inject(HttpTestingController);
  });

  it('creates a household and refreshes the profile', async () => {
    const result = service.create('Home');
    controller
      .expectOne('/api/v1/households')
      .flush({ id: HOUSEHOLD, name: 'Home' });
    await vi.waitFor(() => controller.expectOne('/api/v1/me').flush(me));

    expect(await result).toBe(true);
    expect(TestBed.inject(SessionService).hasHousehold()).toBe(true);
  });

  it('joins with the token extracted from the invite link', async () => {
    const result = service.join('https://x.example/household-setup?invite=tok');
    controller
      .expectOne('/api/v1/invites/tok/accept')
      .flush({ id: HOUSEHOLD, name: 'Home' });
    await vi.waitFor(() => controller.expectOne('/api/v1/me').flush(me));

    expect(await result).toBe(true);
  });

  it('reports an expired invite as translation key', async () => {
    const result = service.join('tok');
    controller
      .expectOne('/api/v1/invites/tok/accept')
      .flush('gone', { status: 410, statusText: 'Gone' });

    expect(await result).toBe(false);
    expect(service.error()).toBe('errors.inviteExpired');
  });
});
