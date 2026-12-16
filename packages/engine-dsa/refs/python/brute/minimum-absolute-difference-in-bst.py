from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    vals = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        vals.append(node.val)
        inorder(node.right)

    inorder(root)
    best = float("inf")
    for i in range(1, len(vals)):
        best = min(best, vals[i] - vals[i - 1])
    return best
