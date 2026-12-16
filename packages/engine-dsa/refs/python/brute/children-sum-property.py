from typing import Any, List, Optional
from collections import deque

def solve(tree: Optional[TreeNode]) -> bool:
    if tree is None:
        return True
    queue = deque([tree])
    while queue:
        node = queue.popleft()
        if node.left is None and node.right is None:
            continue
        s = (0 if node.left is None else node.left.val) + (0 if node.right is None else node.right.val)
        if node.val != s:
            return False
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    return True
