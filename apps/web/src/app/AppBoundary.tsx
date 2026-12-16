import { Button, StateMessage } from '@odyssey/ui';
import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * The last boundary. Catches anything `StudioBoundary` does not.
 *
 * `StudioBoundary` covers a studio that fails to *arrive*. This one covers a studio — or the
 * shell, or the dashboard — that arrives and then throws while rendering, which React handles by
 * unmounting the whole tree. Without a boundary at the root, the result is a white page: no
 * message, no action, and nothing to distinguish it from a failed download or a crashed tab.
 *
 * It says two things deliberately. That the learner's work is still there, because the obvious
 * fear when an application vanishes is that the work went with it and here it genuinely did not —
 * progress is in `localStorage`, untouched by a render failure. And that reloading is safe, which
 * is true for the same reason.
 *
 * It does NOT offer to clear anything. A crash is the worst moment to put a destructive button
 * in front of someone, and `Q-G2` asks for a next action, not for every action.
 */
export class AppBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // The learner gets the message below; whoever is debugging gets the stack. There is no
    // reporting endpoint and this is not collected anywhere — see docs/PRIVACY.md.
    console.error('Odyssey stopped while rendering.', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="boundary" data-app-boundary>
        <StateMessage
          kind="blocked"
          heading="Odyssey stopped unexpectedly."
          next="Reload the page. Your saved work is in this browser's storage and a crash does not touch it."
          action={
            <Button
              variant="primary"
              onClick={() => {
                window.location.reload();
              }}
            >
              Reload Odyssey
            </Button>
          }
        >
          <p>
            Something in the page threw an error this version does not handle. The details are in
            the browser console; nothing was sent anywhere, because Odyssey has nowhere to send
            it.
          </p>
        </StateMessage>
      </main>
    );
  }
}
