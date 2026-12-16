from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    def height(node):
        return 0 if node is None else 1 + max(height(node.left), height(node.right))

    def collect(node, depth, level):
        if node is None:
            return
        if depth == 0:
            level.append(node.val)
            return
        collect(node.left, depth - 1, level)
        collect(node.right, depth - 1, level)

    levels = []
    for d in range(height(root)):
        level = []
        collect(root, d, level)
        levels.append(level)
    return levels
