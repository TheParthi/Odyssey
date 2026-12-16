from typing import Any, List, Optional

def solve(root: int, left: List[int], right: List[int]) -> str:
    n = len(left)
    full = True
    max_pos = 0
    stack = [] if n == 0 else [(root, 1)]
    while stack:
        u, p = stack.pop()
        max_pos = max(max_pos, p)
        if (left[u] == -1) != (right[u] == -1):
            full = False
        if left[u] != -1:
            stack.append((left[u], min(2 * p, n + 1)))
        if right[u] != -1:
            stack.append((right[u], min(2 * p + 1, n + 1)))
    complete = max_pos == n
    perfect = complete and (n & (n + 1)) == 0
    return ' '.join('YES' if ok else 'NO' for ok in (full, complete, perfect))
