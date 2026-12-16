from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    lo = hi = tree.val
    stack = [tree]
    while stack:
        node = stack.pop()
        lo = min(lo, node.val)
        hi = max(hi, node.val)
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return [lo, hi]
