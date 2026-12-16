/**
 * Clicking a step shows that step's content (UI standard §13). The page switches its own tabs;
 * this moves the parts it does not own: the left pane's scroll, the editor's focus, and the
 * test panel's tab (PracticeBench listens for the event).
 */
export type StepTarget = 'top' | 'hints' | 'editor' | 'results' | 'submit' | 'none';
export const PANEL_EVENT = 'odyssey:problem-panel';

export function showStep(target: StepTarget) {
  requestAnimationFrame(() => {
    const left = document.querySelector<HTMLElement>('.plyt__left');
    if (target === 'top' && left) left.scrollTop = 0;
    // The step panel when the page has one (its top edge, not the hint list inside it), else the
    // studio's own hints section.
    else if (target === 'hints') (document.querySelector<HTMLElement>('.plyt__left .pstep') ?? document.getElementById('pprob-hints'))?.scrollIntoView({ block: 'start' });
    else if (target === 'editor') document.querySelector<HTMLElement>('.plyt__right .cm-content')?.focus();
    else if (target === 'results' || target === 'submit') dispatchEvent(new CustomEvent(PANEL_EVENT, { detail: target }));
  });
}
