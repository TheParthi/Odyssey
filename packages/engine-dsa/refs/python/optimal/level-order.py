from collections import deque
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    levels = []
    if root is None:
        return levels
    q = deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        levels.append(level)
    return levels
