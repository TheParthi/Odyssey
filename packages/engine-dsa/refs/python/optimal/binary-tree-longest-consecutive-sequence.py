from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    answer = 0

    def dfs(node, parent_val, length):
        nonlocal answer
        if node is None:
            return
        run = length + 1 if node.val == parent_val + 1 else 1
        answer = max(answer, run)
        dfs(node.left, node.val, run)
        dfs(node.right, node.val, run)

    dfs(root, root.val, 0)
    return answer
