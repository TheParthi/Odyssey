from typing import List, Optional


def solve(root: Optional[TreeNode], target: float, k: int) -> List[int]:
    vals = []

    def inorder(node):
        if node is None:
            return
        inorder(node.left)
        vals.append(node.val)
        inorder(node.right)

    inorder(root)
    lo, hi = 0, len(vals) - 1
    while hi - lo + 1 > k:
        if abs(vals[lo] - target) > abs(vals[hi] - target):
            lo += 1
        else:
            hi -= 1
    return vals[lo:hi + 1]
