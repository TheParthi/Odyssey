from collections import deque
from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    queue = deque([root])
    level = 0
    best = 0
    best_sum = float('inf')
    while queue:
        level += 1
        s = 0
        for _ in range(len(queue)):
            node = queue.popleft()
            s += node.val
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        if s < best_sum:
            best_sum = s
            best = level
    return best
