import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SessionService } from '../../core/session-service';
import { ProfileService } from './profile-service';

const ME = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const OTHER = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f';

describe('ProfileService', () => {
  let service: ProfileService;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const session = TestBed.inject(SessionService);
    session.signIn('t');
    session.setMe({
      id: ME,
      displayName: 'A',
      householdId: OTHER,
      role: 'admin',
    });
    service = TestBed.inject(ProfileService);
    controller = TestBed.inject(HttpTestingController);
  });

  async function loadMembers(members: { id: string; role: string }[]) {
    const loading = service.load();
    controller
      .expectOne('/api/v1/members')
      .flush(members.map((m) => ({ ...m, displayName: 'x' })));
    await loading;
  }

  it('blocks deletion for the last admin while others remain', async () => {
    await loadMembers([
      { id: ME, role: 'admin' },
      { id: OTHER, role: 'member' },
    ]);
    expect(service.deletionBlocked()).toBe(true);
  });

  it('announces household deletion and deletes the profile', async () => {
    await loadMembers([{ id: ME, role: 'admin' }]);
    expect(service.householdWillBeDeleted()).toBe(true);
    const deleting = service.deleteProfile();
    controller.expectOne('/api/v1/members/me').flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    expect(await deleting).toBe(true);
  });
});
