from typing import Any, List, Optional


def solve(root: Optional[TreeNode], p: int, q: int) -> Optional[int]:
    answer = None

    def count(node):
        nonlocal answer
        if node is None:
            return 0
        left = count(node.left)
        right = count(node.right)
        here = 1 if node.val == p or node.val == q else 0
        total = left + right + here
        if total == 2 and answer is None:
            answer = node.val
        return total

    count(root)
    return answer
