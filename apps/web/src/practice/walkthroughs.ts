import type { PracticeStudio } from './catalogues.js';
import type { WalkthroughStep } from './FirstRunWalkthrough.js';

/**
 * Per-studio first-run tours: four steps that name what is really on screen, in the order a
 * learner meets it. Kept in step with the studio home, the bank and the shared problem page
 * (steps bar, Run / Simulate / Submit, the solution behind "Show the solution now").
 */
export const WALKTHROUGHS: Readonly<Record<PracticeStudio, { readonly title: string; readonly steps: ReadonlyArray<WalkthroughStep> }>> = {
  dsa: {
    title: 'How Data Structures works',
    steps: [
      { title: 'A lesson is a real run', body: 'Each lesson has three panes: the text, the operations you run, and the structure they build. Press Run, then step through and watch the cost counters move.' },
      { title: 'The problem bank', body: 'Problem bank, at the right of this bar, lists every problem by topic. Rows with a workspace open into a split page: the problem on the left, your code on the right.' },
      { title: 'Work in steps', body: 'The steps bar on a problem goes Understand, Plan, Code, Run or simulate, Submit, Review. Run checks the examples, Simulate steps through your own code, Submit adds 40 hidden tests.' },
      { title: 'Pick up where you left off', body: 'This bar shows your last problem and the next one without a pass. Revision lists what is due, and Timed practice runs the next problem against the clock with hints locked.' },
    ],
  },
  sql: {
    title: 'How SQL works',
    steps: [
      { title: 'A real database', body: 'Every query runs in PostgreSQL inside this browser. The rows, the plan and the execution spine are what the engine produced, never a mock.' },
      { title: 'Lessons, one task at a time', body: 'Each lesson gives you a task on the left and the editor on the right. Run shows the rows; Simulate also opens the execution spine, stage by stage.' },
      { title: 'The problem bank', body: 'Problem bank, at the right of this bar, opens the SQL problems. Submit compares your result with the expected rows on every dataset.' },
      { title: 'Pick up where you left off', body: 'This bar shows your last problem and the next one without a pass. Revision lists what is due, and Timed practice runs the next problem against the clock.' },
    ],
  },
  'system-design': {
    title: 'How System Design works',
    steps: [
      { title: 'Lessons build the model', body: 'Lessons explain each component with numbers the model computes. Every computed number is labelled as modelled, not measured.' },
      { title: 'Interview prompts', body: 'Interview prompts, at the right of this bar, opens the 18 prompts. Each runs Requirements, Estimate, Design, Solution, Check targets, Break it, then Rubric review.' },
      { title: 'Break it on purpose', body: 'The failure lab injects a fault into your design and shows what the model predicts. Run it before you read the rubric.' },
      { title: 'Timed practice', body: 'Timed practice runs a prompt in timed phases. It is private and self-paced; hints stay locked until you finish.' },
    ],
  },
  lld: {
    title: 'How Low-Level Design works',
    steps: [
      { title: 'Lessons on modelling', body: 'Each lesson has a model you can change; the code and the findings are computed from it, so the three never disagree.' },
      { title: 'The problem bank', body: 'Problem bank, at the right of this bar, lists the design problems. Each opens with the requirements on the left and your files on the right.' },
      { title: 'Run the scenarios', body: 'Run plays the example scenarios; Submit plays them all, including edge and must-refuse ones, and shows the first step where your output differs. Your design tab draws your classes.' },
      { title: 'Pick up where you left off', body: 'This bar shows your last problem and the next one without a pass. Revision lists what is due, and Timed practice runs the next problem against the clock.' },
    ],
  },
};
