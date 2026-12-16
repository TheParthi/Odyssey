from typing import Any, List, Optional

from collections import deque

def solve(tree: Optional[TreeNode]) -> int:
    best = 0
    queue = deque([(tree, 0)])
    while queue:
        size = len(queue)
        first = queue[0][1]
        last = queue[-1][1]
        best = max(best, last - first + 1)
        for _ in range(size):
            node, idx = queue.popleft()
            pos = idx - first
            if node.left:
                queue.append((node.left, 2 * pos + 1))
            if node.right:
                queue.append((node.right, 2 * pos + 2))
    return best
