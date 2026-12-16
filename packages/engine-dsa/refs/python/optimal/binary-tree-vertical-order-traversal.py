from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    if root is None:
        return []
    cols = {}
    queue = [(root, 0)]
    head = 0
    lo = hi = 0
    while head < len(queue):
        node, col = queue[head]
        head += 1
        cols.setdefault(col, []).append(node.val)
        lo = min(lo, col)
        hi = max(hi, col)
        if node.left is not None:
            queue.append((node.left, col - 1))
        if node.right is not None:
            queue.append((node.right, col + 1))
    return [cols[c] for c in range(lo, hi + 1)]
