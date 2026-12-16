from typing import Any, List, Optional
from collections import deque

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    levels = []
    if tree is None:
        return levels
    queue = deque([tree])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        levels.append(level)
    for d in range(1, len(levels), 2):
        levels[d].reverse()
    return levels
