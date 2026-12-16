from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> int:
    leaves = set()
    seen = set()
    stack = [root]
    while stack:
        node = stack.pop()
        if id(node) in seen:
            continue
        seen.add(id(node))
        if (node.left is not None and node.right is not None
                and node.left.right is node and node.right.left is node):
            leaves.add(id(node))
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    height = 0

    def walk(node, depth):
        nonlocal height
        height = max(height, depth)
        if id(node) in leaves:
            return
        if node.left is not None:
            walk(node.left, depth + 1)
        if node.right is not None:
            walk(node.right, depth + 1)

    walk(root, 0)
    return height
