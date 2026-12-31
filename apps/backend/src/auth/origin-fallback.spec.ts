import type {IncomingMessage, ServerResponse} from 'node:http';
import {originFallback} from './origin-fallback';

function run(headers: Record<string, string>, trusted = ['capacitor://localhost']) {
  const req = {headers} as unknown as IncomingMessage;
  const next = vi.fn();
  originFallback(trusted)(req, {} as ServerResponse, next);
  expect(next).toHaveBeenCalled();
  return req.headers.origin;
}

describe('originFallback', () => {
  it('restores a missing Origin from a trusted fallback header', () => {
    expect(run({'x-paratus-origin': 'capacitor://localhost'})).toBe('capacitor://localhost');
  });

  it('ignores untrusted fallback values', () => {
    expect(run({'x-paratus-origin': 'https://evil.example'})).toBeUndefined();
  });

  it('keeps an existing Origin', () => {
    expect(run({origin: 'http://a', 'x-paratus-origin': 'capacitor://localhost'})).toBe('http://a');
  });
});
