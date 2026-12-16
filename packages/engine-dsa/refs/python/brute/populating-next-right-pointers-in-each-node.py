from collections import deque
from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    if root is None:
        return root
    queue = deque([root])
    while queue:
        size = len(queue)
        prev = None
        for _ in range(size):
            node = queue.popleft()
            if prev is not None:
                prev.next = node
            prev = node
            if node.left is not None:
                queue.append(node.left)
                queue.append(node.right)
    return root
