import { TestBed } from '@angular/core/testing';
import { buttonByText, host, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Login } from './login';
import { LoginContainer } from './login-container';

describe('Login', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('emits googleSignIn when the button is clicked', async () => {
    const fixture = TestBed.createComponent(Login);
    const emitted = vi.fn();
    fixture.componentInstance.googleSignIn.subscribe(emitted);
    await settle(fixture);

    buttonByText(host(fixture), 'Sign in with Google').click();

    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('shows the translated error', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.componentRef.setInput('error', 'errors.generic');
    await settle(fixture);

    expect(
      host(fixture).querySelector('[role="alert"]')?.textContent,
    ).toContain('Something went wrong');
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(LoginContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-login')).not.toBeNull();
  });
});
