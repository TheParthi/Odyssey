from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    memo = {}

    def rob(node):
        if node is None:
            return 0
        if id(node) in memo:
            return memo[id(node)]
        take = node.val
        if node.left is not None:
            take += rob(node.left.left) + rob(node.left.right)
        if node.right is not None:
            take += rob(node.right.left) + rob(node.right.right)
        skip = rob(node.left) + rob(node.right)
        best = max(take, skip)
        memo[id(node)] = best
        return best

    return rob(root)
