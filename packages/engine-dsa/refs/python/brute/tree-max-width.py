from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> int:
    best = 0
    row = [tree]
    while any(n is not None for n in row):
        first = next(i for i, n in enumerate(row) if n is not None)
        last = max(i for i, n in enumerate(row) if n is not None)
        best = max(best, last - first + 1)
        nxt = []
        for n in row:
            if n is None:
                nxt.extend([None, None])
            else:
                nxt.extend([n.left, n.right])
        row = nxt
    return best
