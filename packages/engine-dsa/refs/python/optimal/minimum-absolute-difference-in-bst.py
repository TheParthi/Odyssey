from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    stack = []
    node = root
    prev = None
    best = float('inf')
    while node is not None or stack:
        while node is not None:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if prev is not None:
            best = min(best, node.val - prev)
        prev = node.val
        node = node.right
    return best
