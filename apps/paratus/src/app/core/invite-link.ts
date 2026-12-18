/** Builds the link members share to invite someone. */
export function inviteLinkOf(origin: string, token: string): string {
  return `${origin}/household-setup?invite=${encodeURIComponent(token)}`;
}

/** Extracts the invite token from a pasted link; a bare token is accepted as well. */
export function inviteTokenOf(input: string): string {
  const value = input.trim();
  try {
    const token = new URL(value).searchParams.get('invite');
    if (token) return token;
  } catch {
    // Not a URL: treat the input as the token itself.
  }
  return value;
}
