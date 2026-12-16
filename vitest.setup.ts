/**
 * Registers `@testing-library/jest-dom`'s matchers (`toBeInTheDocument`,
 * `toHaveAccessibleName`, …) for the component tests.
 *
 * Both dependencies were in `package.json` and used by nothing: the unit suite was entirely
 * pure logic, and every rendered assertion lived in Playwright. That is still the right split
 * for anything a learner can see. This exists for the one case Playwright cannot reach — a
 * component that throws *while rendering*, which is what the root error boundary is for and
 * which no amount of clicking can provoke from outside.
 *
 * Importing it under the node environment is harmless; it only adds matchers.
 */
import '@testing-library/jest-dom/vitest';
