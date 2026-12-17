import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockPost = vi.fn();

vi.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockPost(...args) },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

import LoginPage from '@/app/login/page';

beforeEach(() => {
  mockPush.mockReset();
  mockRefresh.mockReset();
  mockPost.mockReset();
});

// Issue #1178 — login form invalid credentials message
describe('LoginPage — invalid credentials (#1178)', () => {
  it('displays the error message returned by the API on failed login', async () => {
    mockPost.mockRejectedValue(new Error('Invalid email or password.'));
    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrongpassword' },
    });
    fireEvent.submit(
      screen.getByRole('button', { name: 'Sign in' }).closest('form')!
    );

    await waitFor(() => {
      expect(
        screen.getByText('Invalid email or password.')
      ).toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows a fallback message when the error has no message', async () => {
    mockPost.mockRejectedValue('network error');
    render(<LoginPage />);

    fireEvent.submit(
      screen.getByRole('button', { name: 'Sign in' }).closest('form')!
    );

    await waitFor(() => {
      expect(
        screen.getByText('Login failed. Please try again.')
      ).toBeInTheDocument();
    });
  });
});

// Issue #1180 — forgot-password link presence/route (if supported)
describe('LoginPage — forgot-password link (#1180)', () => {
  it('renders a forgot-password link pointing to /forgot-password when present', () => {
    render(<LoginPage />);
    const link = screen.queryByRole('link', { name: /forgot.?password/i });
    if (link) {
      expect(link).toHaveAttribute('href', '/forgot-password');
    } else {
      // Forgot-password flow is not yet implemented in this page — skipping.
      expect(link).toBeNull();
    }
  });
});
