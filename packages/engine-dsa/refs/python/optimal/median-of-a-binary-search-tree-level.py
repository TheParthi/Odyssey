from typing import Optional


def solve(root: Optional[TreeNode], level: int) -> int:
    row = [root] if root is not None else []
    depth = 0
    while depth < level and row:
        below = []
        for node in row:
            if node.left is not None:
                below.append(node.left)
            if node.right is not None:
                below.append(node.right)
        row = below
        depth += 1
    if not row:
        return -1
    return row[len(row) // 2].val
