from typing import Any, List, Optional


def solve(root: Optional[TreeNode], p: int, q: int) -> int:
    if p == q:
        return 0
    answer = -1

    def reach(node):
        nonlocal answer
        if node is None:
            return -1
        left = reach(node.left)
        right = reach(node.right)
        here = node.val == p or node.val == q
        below = max(left, right)
        if left >= 0 and right >= 0:
            answer = left + right + 2
        elif here and below >= 0:
            answer = below + 1
        elif here:
            return 0
        elif below >= 0:
            return below + 1
        return -1

    reach(root)
    return answer
