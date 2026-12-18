import { inviteLinkOf, inviteTokenOf } from './invite-link';

describe('invite links', () => {
  it('round-trips a token through the link', () => {
    const link = inviteLinkOf('https://paratus.example', 'ab_-12');
    expect(inviteTokenOf(link)).toBe('ab_-12');
  });

  it('accepts a bare token and trims whitespace', () => {
    expect(inviteTokenOf('  abc123 ')).toBe('abc123');
  });
});
