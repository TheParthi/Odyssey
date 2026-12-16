import { Button, StateMessage } from '@odyssey/ui';
import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * Catches a studio that fails to arrive.
 *
 * Studios are code-split (`App.tsx`), which means opening one is a network request. Without this,
 * a failed chunk load leaves React's `Suspense` fallback on screen **forever** — a spinner that
 * will never resolve, with nothing said and nothing to press. `Q-G2` forbids exactly that: every
 * error, empty and failure state must name a next action.
 *
 * Found on 2026-12-06 by a test that went offline before opening a studio. It had been passing
 * until the studios were split, because the workspace used to be in the entry chunk and there
 * was no second request to fail.
 *
 * A class component because React offers no hook for this, and `key` is how a caller resets it:
 * changing studio remounts the boundary, so one studio failing does not poison the next.
 */
export class StudioBoundary extends Component<
  { children: ReactNode; studioTitle: string; onHome: () => void },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Kept visible in the console on purpose: a learner gets the message below, and whoever is
    // debugging gets the stack. `Q-G7` counts console errors on the ten core flows, and this is
    // not one of them — it only runs when a studio has genuinely failed to load.
    console.error('A studio failed to load.', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <StateMessage
        kind="blocked"
        heading={`The ${this.props.studioTitle} workspace could not be downloaded.`}
        next="Check your connection and reload the page. Your progress is stored in this browser and has not been lost."
        action={<Button onClick={this.props.onHome}>Back to the studios</Button>}
      >
        <p>
          Odyssey downloads each studio only when you open it, so the rest of the application is
          working — this one request did not arrive.
        </p>
      </StateMessage>
    );
  }
}
