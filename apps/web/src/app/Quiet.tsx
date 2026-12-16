import { Component, type ReactNode } from 'react';

/**
 * For a part the page can do without, such as a picture. If it does not download, or breaks, the
 * page stays and `instead` is shown: without this, one lost file took the whole site down.
 */
export class Quiet extends Component<{ children: ReactNode; instead?: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override render() {
    return this.state.broken ? (this.props.instead ?? null) : this.props.children;
  }
}
