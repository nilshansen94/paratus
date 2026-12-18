import {HttpErrorResponse} from '@angular/common/http';
import {describe, expect, it, vi} from 'vitest';
import {errorDetailOf} from './api';

describe('errorDetailOf', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);

  it('describes a request that never reached the server', () => {
    const detail = errorDetailOf(
      new HttpErrorResponse({
        status: 0,
        url: 'http://host/api/v1/x',
        error: new ProgressEvent('error'),
      }),
    );
    expect(detail).toContain('http://host/api/v1/x');
    expect(detail).toContain('status 0');
    expect(detail).toContain('event: error');
  });

  it('includes a truncated response body', () => {
    const detail = errorDetailOf(
      new HttpErrorResponse({
        status: 500,
        error: {message: 'x'.repeat(500)},
      }),
    );
    expect(detail).toContain('status 500');
    expect(detail.length).toBeLessThan(600);
  });
});
