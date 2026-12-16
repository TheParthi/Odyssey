from typing import Any, List, Optional

from collections import deque

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    levels = []
    if tree is None:
        return levels
    queue = deque([tree])
    left_to_right = True
    while queue:
        size = len(queue)
        level = [0] * size
        for k in range(size):
            node = queue.popleft()
            level[k if left_to_right else size - 1 - k] = node.val
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)
        left_to_right = not left_to_right
    return levels
