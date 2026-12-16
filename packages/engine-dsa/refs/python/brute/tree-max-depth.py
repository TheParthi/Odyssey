from typing import Any, List, Optional
from collections import deque

def solve(tree: Optional[TreeNode]) -> int:
    if tree is None:
        return 0
    depth = 0
    queue = deque([tree])
    while queue:
        for _ in range(len(queue)):
            node = queue.popleft()
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        depth += 1
    return depth
