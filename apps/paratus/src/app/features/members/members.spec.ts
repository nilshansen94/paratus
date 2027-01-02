import { TestBed } from '@angular/core/testing';
import { MEMBERS } from '../../../testing/fixtures';
import { buttonByText, host, isDisabled, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Members } from './members';
import { MembersContainer } from './members-container';

describe('Members', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('lets admins remove other members but not themselves', async () => {
    const fixture = TestBed.createComponent(Members);
    const removed = vi.fn();
    fixture.componentInstance.removeMember.subscribe(removed);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[0].id);
    await settle(fixture);

    const buttons = Array.from(
      host(fixture).querySelectorAll<HTMLElement>('ion-button'),
    ).filter((button) => button.getAttribute('aria-label') === 'Remove');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].querySelector('ion-icon')).not.toBeNull();
    buttons[0].click();

    expect(removed).toHaveBeenCalledWith(MEMBERS[1].id);
  });

  it('lets admins change the role of others but not their own', async () => {
    const fixture = TestBed.createComponent(Members);
    const changed = vi.fn();
    fixture.componentInstance.changeRole.subscribe(changed);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[0].id);
    await settle(fixture);

    const labels = Array.from(
      host(fixture).querySelectorAll<HTMLElement>('ion-button'),
    ).map((button) => button.getAttribute('aria-label'));
    expect(labels).toContain('Make admin');
    expect(labels).not.toContain('Remove admin rights');
    host(fixture)
      .querySelector<HTMLElement>('ion-button[aria-label="Make admin"]')!
      .click();
    expect(changed).toHaveBeenCalledWith({ id: MEMBERS[1].id, role: 'admin' });
  });

  it('hides admin actions for regular members', async () => {
    const fixture = TestBed.createComponent(Members);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[1].id);
    await settle(fixture);

    expect(host(fixture).textContent).not.toContain('Copy link');
  });

  it('only offers a copy button for the invite link', async () => {
    const fixture = TestBed.createComponent(Members);
    const copied = vi.fn();
    fixture.componentInstance.copyInviteLink.subscribe(copied);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[0].id);
    await settle(fixture);

    expect(host(fixture).textContent).not.toContain('http');
    buttonByText(host(fixture), 'Copy link').click();

    expect(copied).toHaveBeenCalledTimes(1);
  });

  it('always shows the leave button, also for regular members', async () => {
    const fixture = TestBed.createComponent(Members);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[1].id);
    await settle(fixture);

    expect(isDisabled(buttonByText(host(fixture), 'Leave household'))).toBe(
      false,
    );
  });

  it('blocks leaving for the last admin while others remain', async () => {
    const fixture = TestBed.createComponent(Members);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('currentUserId', MEMBERS[0].id);
    fixture.componentRef.setInput('leaveBlocked', true);
    await settle(fixture);

    expect(isDisabled(buttonByText(host(fixture), 'Leave household'))).toBe(
      true,
    );
  });

  it('asks for confirmation before deleting the household', async () => {
    const fixture = TestBed.createComponent(Members);
    const left = vi.fn();
    fixture.componentInstance.leaveHousehold.subscribe(left);
    fixture.componentRef.setInput('members', [MEMBERS[0]]);
    fixture.componentRef.setInput('currentUserId', MEMBERS[0].id);
    fixture.componentRef.setInput('householdWillBeDeleted', true);
    await settle(fixture);

    buttonByText(host(fixture), 'Leave household').click();
    await settle(fixture);
    expect(left).not.toHaveBeenCalled();

    buttonByText(host(fixture), 'Leave and delete household').click();
    expect(left).toHaveBeenCalledTimes(1);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(MembersContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-members')).not.toBeNull();
  });
});
