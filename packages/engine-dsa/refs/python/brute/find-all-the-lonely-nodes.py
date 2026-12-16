from collections import deque
from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    def find_parent(cur, target):
        if cur is None:
            return None
        if cur.left is target or cur.right is target:
            return cur
        found = find_parent(cur.left, target)
        return found if found is not None else find_parent(cur.right, target)

    lonely = []
    queue = deque([root])
    while queue:
        node = queue.popleft()
        parent = find_parent(root, node)
        if parent is not None and (parent.left is None or parent.right is None):
            lonely.append(node.val)
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    return lonely
