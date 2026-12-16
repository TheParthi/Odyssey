import { dynamicArray } from './algorithms/rest-a/fundamentals/dynamic-array.js';
import { manageStudents } from './algorithms/rest-a/fundamentals/manage-students.js';
import { pointerTraversal } from './algorithms/rest-a/fundamentals/pointer-traversal.js';
import { printStudentRecord } from './algorithms/rest-a/fundamentals/print-student-record.js';
import { updateStudentRecord } from './algorithms/rest-a/fundamentals/update-student-record.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-48 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_48 = [
  pointerTraversal,
  dynamicArray,
  updateStudentRecord,
  printStudentRecord,
  manageStudents,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
