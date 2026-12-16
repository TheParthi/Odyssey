import type { SourceCredit, SourceLink } from '../../types.js';

/**
 * The TakeUForward article each x-row was found on, for the rows the TakeUForward site check
 * added to the owner's list (x002 to x073). Title, page and date are copied from
 * apps/web/src/content/dsa-bank/sources/dsa-sources.jsonl (field `best`), the same record the web
 * catalogue shows, so a problem page and its algorithm credit name the same article. x001 is a
 * lesson listed on the live A2Z sheet page, not an article, so it is not here.
 *
 * The site check opened each article by script and found its title names the problem; no person
 * has read the pages, so every credit stays `opened: false`.
 */
export const X_ARTICLES = {
  x002: { title: 'Maximum Sum Circular Subarray', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-sum-circular-subarray', checked: '2026-12-07' },
  x003: { title: 'Product of Array Except Self', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/product-of-array-except-self', checked: '2026-12-07' },
  x004: { title: 'Contains Duplicate II', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/contains-duplicate-ii', checked: '2026-12-07' },
  x005: { title: 'Subarray Sum Equals K', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/subarray-sum-equals-k', checked: '2026-12-07' },
  x006: { title: 'Continuous Subarray Sum', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/continuous-subarray-sum', checked: '2026-12-07' },
  x007: { title: 'Intersection of Two Arrays', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/intersection-of-two-arrays', checked: '2026-12-07' },
  x008: { title: 'Valid Palindrome', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/valid-palindrome', checked: '2026-12-07' },
  x009: { title: 'Two Sum II - Input Array Is Sorted', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/two-sum-ii-input-array-is-sorted', checked: '2026-12-07' },
  x010: { title: 'Container With Most Water', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/container-with-most-water', checked: '2026-12-07' },
  x011: { title: 'Boats to Save People', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/boats-to-save-people', checked: '2026-12-07' },
  x012: { title: 'Merge Sorted Array', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/merge-sorted-array', checked: '2026-12-07' },
  x013: { title: 'Evaluate Reverse Polish Notation', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/evaluate-reverse-polish-notation', checked: '2026-12-07' },
  x014: { title: 'Decode String', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/decode-string', checked: '2026-12-07' },
  x015: { title: 'Kth Smallest Element in a Sorted Matrix', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/kth-smallest-element-in-a-sorted-matrix', checked: '2026-12-07' },
  x016: { title: 'Maximum Average Subarray I', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-average-subarray-i', checked: '2026-12-07' },
  x017: { title: 'Verifying an Alien Dictionary', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/verifying-an-alien-dictionary', checked: '2026-12-07' },
  x018: { title: 'Find All Anagrams in a String', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/find-all-anagrams-in-a-string', checked: '2026-12-07' },
  x019: { title: 'Minimum Index Sum of Two Lists', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-index-sum-of-two-lists', checked: '2026-12-07' },
  x020: { title: 'Design HashMap', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-hashmap', checked: '2026-12-07' },
  x021: { title: 'Design HashSet', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-hashset', checked: '2026-12-07' },
  x022: { title: 'Insert Delete GetRandom O(1)', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/insert-delete-getrandom-o1', checked: '2026-12-07' },
  x023: { title: 'Minimum Size Subarray Sum', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-size-subarray-sum', checked: '2026-12-07' },
  x024: { title: 'Design Circular Queue', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-circular-queue', checked: '2026-12-07' },
  x025: { title: 'Daily Temperatures', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/daily-temperatures', checked: '2026-12-07' },
  x026: { title: 'Minimum Speed to Arrive on Time', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-speed-to-arrive-on-time', checked: '2026-12-07' },
  x027: { title: 'Maximum Running Time of N Computers', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-running-time-of-n-computers', checked: '2026-12-07' },
  x028: { title: 'Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit', checked: '2026-12-07' },
  x029: { title: 'Permutation in String', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/permutation-in-string', checked: '2026-12-07' },
  x030: { title: 'Pacific Atlantic Water Flow', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/pacific-atlantic-water-flow', checked: '2026-12-07' },
  x031: { title: 'Magnetic Force Between Two Balls', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/magnetic-force-between-two-balls', checked: '2026-12-07' },
  x032: { title: 'Min Cost Climbing Stairs', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/min-cost-climbing-stairs', checked: '2026-12-07' },
  x033: { title: 'Shortest Path in Binary Matrix', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/shortest-path-in-binary-matrix', checked: '2026-12-07' },
  x034: { title: 'Search in a Binary Search Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/search-in-a-binary-search-tree', checked: '2026-12-07' },
  x035: { title: 'Validate Binary Search Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/validate-binary-search-tree', checked: '2026-12-07' },
  x036: { title: 'Lowest Common Ancestor of a Binary Search Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/lowest-common-ancestor-of-a-binary-search-tree', checked: '2026-12-07' },
  x037: { title: 'Delete and Earn', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/delete-and-earn', checked: '2026-12-07' },
  x038: { title: 'Minimum Path Sum', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-path-sum', checked: '2026-12-07' },
  x039: { title: 'Dungeon Game', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/dungeon-game', checked: '2026-12-07' },
  x040: { title: 'Insert into a Binary Search Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/insert-into-a-binary-search-tree', checked: '2026-12-07' },
  x041: { title: 'Binary Search Tree Iterator', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-search-tree-iterator', checked: '2026-12-07' },
  x042: { title: 'Minimum Absolute Difference in BST', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-absolute-difference-in-bst', checked: '2026-12-07' },
  x043: { title: 'Parallel Courses III', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/parallel-courses-iii', checked: '2026-12-07' },
  x044: { title: 'Recover Binary Search Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/recover-binary-search-tree', checked: '2026-12-07' },
  x045: { title: 'Maximum Sum BST in Binary Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-sum-bst-in-binary-tree', checked: '2026-12-07' },
  x046: { title: 'Reverse Linked List II', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/reverse-linked-list-ii', checked: '2026-12-07' },
  x047: { title: 'Reorder List', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/reorder-list', checked: '2026-12-07' },
  x048: { title: 'Swap Nodes in Pairs', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/swap-nodes-in-pairs', checked: '2026-12-07' },
  x049: { title: 'Replace Words', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/replace-words', checked: '2026-12-07' },
  x050: { title: 'Search Suggestions System', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/search-suggestions-system', checked: '2026-12-07' },
  x051: { title: 'Word Search II', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/word-search-ii', checked: '2026-12-07' },
  x052: { title: 'Design Add and Search Words Data Structure', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-add-and-search-words-data-structure', checked: '2026-12-07' },
  x053: { title: 'Count Pairs With XOR in a Range', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/count-pairs-with-xor-in-a-range', checked: '2026-12-07' },
  x054: { title: 'Top K Frequent Words', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/top-k-frequent-words', checked: '2026-12-07' },
  x055: { title: 'Find K Pairs with Smallest Sums', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/find-k-pairs-with-smallest-sums', checked: '2026-12-07' },
  x056: { title: 'Smallest Range Covering Elements from K Lists', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/smallest-range-covering-elements-from-k-lists', checked: '2026-12-07' },
  x057: { title: 'Last Stone Weight', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/last-stone-weight', checked: '2026-12-07' },
  x058: { title: 'Reorganize String', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/reorganize-string', checked: '2026-12-07' },
  x059: { title: 'Single-Threaded CPU', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/single-threaded-cpu', checked: '2026-12-07' },
  x060: { title: 'IPO', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/ipo', checked: '2026-12-07' },
  x061: { title: 'Minimum Cost to Hire K Workers', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-cost-to-hire-k-workers', checked: '2026-12-07' },
  x062: { title: 'Minimum Obstacle Removal to Reach Corner', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-obstacle-removal-to-reach-corner', checked: '2026-12-07' },
  x063: { title: 'Redundant Connection', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/redundant-connection', checked: '2026-12-07' },
  x064: { title: 'Minimum Cost to Merge Stones', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-cost-to-merge-stones', checked: '2026-12-07' },
  x065: { title: 'House Robber III', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/house-robber-iii', checked: '2026-12-07' },
  x066: { title: 'Binary Tree Cameras', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-tree-cameras', checked: '2026-12-07' },
  x067: { title: 'Repeated Substring Pattern', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/repeated-substring-pattern', checked: '2026-12-07' },
  x068: { title: 'Repeated String Match', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/repeated-string-match', checked: '2026-12-07' },
  x069: { title: 'Repeated DNA Sequences', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/repeated-dna-sequences', checked: '2026-12-07' },
  x070: { title: 'Path Sum', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/path-sum', checked: '2026-12-07' },
  x071: { title: 'Path Sum II', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/path-sum-ii', checked: '2026-12-07' },
  x072: { title: 'Binary Tree Paths', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-tree-paths', checked: '2026-12-07' },
  x073: { title: 'Invert Binary Tree', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm/invert-binary-tree', checked: '2026-12-07' },
} as const satisfies Readonly<Record<string, { readonly title: string; readonly url: string; readonly checked: string }>>;

export type XArticleId = keyof typeof X_ARTICLES;

/** The TakeUForward article an x-row was found on. */
export function xArticle(id: XArticleId): SourceLink {
  const a = X_ARTICLES[id];
  return { label: `TakeUForward article: "${a.title}" (found by the site check on ${a.checked})`, url: a.url, relation: 'same-problem' };
}

/**
 * Credit for an x-row: the TakeUForward article it was found on comes first in its links. A link
 * a problem file already gives to the same page is dropped, so the article is listed once.
 */
export function xCredit(id: XArticleId, title: string, links: ReadonlyArray<SourceLink>): SourceCredit {
  const a = X_ARTICLES[id];
  return {
    credit: `"${title}" — a TakeUForward article, "${a.title}", found by the site check on ${a.checked} (in neither supplied checklist). Problem by TakeUForward (Striver); Odyssey's statement, data and code are its own.`,
    links: [xArticle(id), ...links.filter((l) => l.url !== a.url)],
    opened: false,
  };
}
