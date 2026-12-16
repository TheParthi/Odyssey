// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StepScrubber } from './WorkspacePanels.js';

function Lesson() {
  const [i, setI] = useState(0);
  return <StepScrubber index={i} total={3} label="" onSeek={setI} onNudge={(d) => setI((s) => s + d)} />;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the lesson step control', () => {
  it('plays to the last step and stops there, and Reset goes back to the first', () => {
    vi.useFakeTimers();
    render(<Lesson />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    for (let n = 0; n < 4; n++) act(() => void vi.advanceTimersByTime(800));
    expect(screen.getByText('step 3 / 3')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Reset to the first step' }));
    expect(screen.getByText('step 1 / 3')).toBeVisible();
  });
});
