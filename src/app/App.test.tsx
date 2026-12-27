import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App Phase 1 shell', () => {
  it('renders Home screen with bottom tabs and unofficial notice', () => {
    render(<App />);
    expect(screen.getAllByText(/JUET Connect/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/unofficial, student-built/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: "D'Equinox 2027" })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Events/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Clubs/i }).length).toBeGreaterThan(0);
  });
});
