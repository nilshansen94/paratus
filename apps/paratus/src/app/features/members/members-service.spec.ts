import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SessionService } from '../../core/session-service';
import { MembersService } from './members-service';

const ME = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const OTHER = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f';

describe('MembersService', () => {
  let service: MembersService;
  let controller: HttpTestingController;

  async function loadMembers(members: { id: string; role: string }[]) {
    const loading = service.load();
    controller
      .expectOne('/api/v1/members')
      .flush(members.map((m) => ({ ...m, displayName: m.id.slice(-1) })));
    await loading;
  }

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
    service = TestBed.inject(MembersService);
    controller = TestBed.inject(HttpTestingController);
  });

  it('blocks leaving for the last admin while others remain', async () => {
    await loadMembers([
      { id: ME, role: 'admin' },
      { id: OTHER, role: 'member' },
    ]);
    expect(service.leaveBlocked()).toBe(true);
    expect(service.householdWillBeDeleted()).toBe(false);
  });

  it('announces household deletion for the only member', async () => {
    await loadMembers([{ id: ME, role: 'admin' }]);
    expect(service.leaveBlocked()).toBe(false);
    expect(service.householdWillBeDeleted()).toBe(true);
  });

  it('copies the invite link and remembers its validity', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const copying = service.copyInviteLink();
    controller
      .expectOne('/api/v1/invites')
      .flush({ token: 'tok', validUntil: '2027-01-08' });
    await copying;

    expect(service.inviteValidUntil()).toBe('2027-01-08');
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('invite=tok'),
    );
    vi.unstubAllGlobals();
  });
});
