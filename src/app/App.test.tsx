import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('App shell & onboarding gate', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('shows Onboarding first on a fresh install', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Welcome to JUET Connect/i })).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 4/i)).toBeInTheDocument();
  });

  it('renders Home screen with bottom tabs once onboarded', async () => {
    localStorage.setItem(
      'juet-connect-user',
      JSON.stringify({
        id: 'u-student',
        fullName: 'Aarav Sharma',
        email: '251b715@juetguna.in',
        enrolmentNo: '251B715',
        branch: 'CSE',
        year: 1,
        phone: '9876543210',
        isAdmin: false,
        isSuspended: false,
        onboarded: true,
      }),
    );
    render(<App />);
    expect(await screen.findByRole('heading', { name: "D'Equinox 2027" })).toBeInTheDocument();
    expect(screen.getAllByText(/JUET Connect/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/unofficial, student-built/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Events/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Clubs/i }).length).toBeGreaterThan(0);
  });
});
