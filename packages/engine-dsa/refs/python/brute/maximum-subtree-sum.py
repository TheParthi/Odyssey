import sys
from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    sys.setrecursionlimit(10000)

    def total(node):
        if node is None:
            return 0
        return node.val + total(node.left) + total(node.right)

    best = None
    best_val = 0
    queue = [root]
    head = 0
    while head < len(queue):
        node = queue[head]
        head += 1
        s = total(node)
        if best is None or s > best:
            best = s
            best_val = node.val
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    return [best_val, best]
