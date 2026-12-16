from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    paths = []
    path = []
    def dfs(node):
        if node is None:
            return
        path.append(node.val)
        if node.left is None and node.right is None:
            paths.append(path[:])
        dfs(node.left)
        dfs(node.right)
        path.pop()
    dfs(tree)
    return paths
