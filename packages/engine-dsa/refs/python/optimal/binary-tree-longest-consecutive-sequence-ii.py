from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    answer = 0

    def dfs(node):
        nonlocal answer
        if node is None:
            return (0, 0)
        left = dfs(node.left)
        right = dfs(node.right)
        inc = dec = 1
        if node.left is not None and node.left.val == node.val + 1:
            inc = left[0] + 1
        if node.left is not None and node.left.val == node.val - 1:
            dec = left[1] + 1
        if node.right is not None and node.right.val == node.val + 1:
            inc = max(inc, right[0] + 1)
        if node.right is not None and node.right.val == node.val - 1:
            dec = max(dec, right[1] + 1)
        answer = max(answer, inc + dec - 1)
        return (inc, dec)

    dfs(root)
    return answer
