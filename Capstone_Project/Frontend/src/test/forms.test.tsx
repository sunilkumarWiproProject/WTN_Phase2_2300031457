import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { api } from '../api/client';
import { AuthProvider } from '../auth/AuthContext';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { Timer } from '../components/Timer';
import { ToastProvider } from '../components/ui';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';

function renderWithAuth(ui: React.ReactElement) {
  return render(<MemoryRouter><AuthProvider>{ui}</AuthProvider></MemoryRouter>);
}

beforeEach(() => {
  vi.restoreAllMocks();
  // Session restore on mount: nobody is logged in.
  vi.spyOn(api, 'get').mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
});

describe('LoginPage', () => {
  it('shows required-field errors and does not call the API', async () => {
    const post = vi.spyOn(api, 'post');
    renderWithAuth(<LoginPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', 'true');
    expect(post).not.toHaveBeenCalled();
  });

  it('shows the server message on wrong credentials', async () => {
    const err = Object.assign(new Error('401'), {
      isAxiosError: true, response: { status: 401, data: { message: 'Invalid username or password' } },
    });
    vi.spyOn(api, 'post').mockRejectedValue(err);
    renderWithAuth(<LoginPage />);

    await userEvent.type(screen.getByLabelText('Username'), 'amy');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password');
  });

  it('posts credentials and never stores a token in web storage', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 'secret.jwt.value' } });
    renderWithAuth(<LoginPage />);
    vi.spyOn(api, 'get').mockResolvedValue({ data: { id: 1, username: 'amy', role: 'STUDENT' } });

    await userEvent.type(screen.getByLabelText('Username'), 'amy');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/login', { username: 'amy', password: 'Secret123' }));
    expect(JSON.stringify({ ...localStorage })).not.toContain('secret.jwt.value');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('secret.jwt.value');
  });
});

describe('LoginPage extras', () => {
  it('does not offer demo accounts', () => {
    renderWithAuth(<LoginPage />);
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
  });

  it('shows a pending-approval notice for faculty awaiting approval', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(Object.assign(new Error('403'), {
      isAxiosError: true,
      response: { status: 403, data: { message: 'Your faculty account is awaiting administrator approval. You can sign in once it is approved.' } },
    }));
    renderWithAuth(<LoginPage />);

    await userEvent.type(screen.getByLabelText('Username'), 'priya');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Approval pending');
    expect(alert).toHaveClass('warning');
  });

  it('toggles password visibility', async () => {
    renderWithAuth(<LoginPage />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});

describe('RegisterPage', () => {
  it('validates every field before submitting', async () => {
    const post = vi.spyOn(api, 'post');
    renderWithAuth(<RegisterPage />);

    await userEvent.type(screen.getByLabelText('Username'), 'a b');
    await userEvent.type(screen.getByLabelText('Email'), 'bad');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'other');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('3-50 characters: letters, digits, . _ -')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('submits a valid form without the confirm field', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
    renderWithAuth(<RegisterPage />);

    await userEvent.type(screen.getByLabelText('Full name'), 'Amy Lee');
    await userEvent.type(screen.getByLabelText('Username'), 'amy');
    await userEvent.type(screen.getByLabelText('Email'), 'amy@x.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/register', {
      fullName: 'Amy Lee', username: 'amy', email: 'amy@x.com', password: 'Secret123', role: 'STUDENT',
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Account created');
  });

  it('registers faculty for approval and explains the next steps', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { status: 'PENDING' } });
    renderWithAuth(<RegisterPage />);

    await userEvent.click(screen.getByRole('radio', { name: /Faculty/ }));
    expect(screen.getByText(/after an administrator approves/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Full name'), 'Priya Sharma');
    await userEvent.type(screen.getByLabelText('Username'), 'priya');
    await userEvent.type(screen.getByLabelText('Email'), 'priya@x.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/register', expect.objectContaining({ role: 'FACULTY' })));
    expect(await screen.findByRole('heading', { name: 'Registration submitted' })).toBeInTheDocument();
    expect(screen.getByText('Administrator review')).toBeInTheDocument();
  });

  it('shows a duplicate-username error from the server', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(Object.assign(new Error('409'), {
      isAxiosError: true, response: { status: 409, data: { message: 'Username already taken' } },
    }));
    renderWithAuth(<RegisterPage />);

    await userEvent.type(screen.getByLabelText('Full name'), 'Amy');
    await userEvent.type(screen.getByLabelText('Username'), 'amy');
    await userEvent.type(screen.getByLabelText('Email'), 'amy@x.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Username already taken');
  });
});

describe('Forced password change', () => {
  const admin = { id: 1, username: 'admin', email: 'a@x.com', fullName: 'System Administrator', role: 'ADMIN', mustChangePassword: true };

  it('blocks every protected page until the initial password is replaced', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: admin });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider><ProtectedRoute><div>Dashboard content</div></ProtectedRoute></AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Set a new password' })).toBeInTheDocument();
    expect(screen.queryByText('Dashboard content')).not.toBeInTheDocument();
  });

  it('validates, then calls the API and unlocks the app', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: admin });
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: {} });
    render(
      <MemoryRouter initialEntries={['/']}>
        <ToastProvider><AuthProvider><ProtectedRoute><div>Dashboard content</div></ProtectedRoute></AuthProvider></ToastProvider>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'Set a new password' });

    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(screen.getByText('Enter your current password')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Current password'), 'Admin@123');
    await userEvent.type(screen.getByLabelText('New password'), 'Str0ngAdminPass');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'Str0ngAdminPass');
    get.mockResolvedValue({ data: { ...admin, mustChangePassword: false } });
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/auth/me/password', { currentPassword: 'Admin@123', newPassword: 'Str0ngAdminPass' }));
    expect(await screen.findByText('Dashboard content')).toBeInTheDocument();
  });
});

describe('Timer', () => {
  it('counts down and fires onExpire exactly once', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    render(<Timer deadline={Date.now() + 3000} onExpire={onExpire} />);
    expect(screen.getByRole('timer')).toHaveTextContent('00:03');

    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole('timer')).toHaveTextContent('00:00');
    act(() => { vi.advanceTimersByTime(5000); });

    expect(onExpire).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('turns critical in the last minute', () => {
    render(<Timer deadline={Date.now() + 30_000} onExpire={() => {}} />);
    expect(screen.getByRole('timer')).toHaveClass('critical');
  });
});
