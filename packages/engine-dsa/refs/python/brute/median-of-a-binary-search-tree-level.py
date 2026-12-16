from typing import Optional


def solve(root: Optional[TreeNode], level: int) -> int:
    found = []
    stack = [(root, 0)]
    while stack:
        node, depth = stack.pop()
        if node is None:
            continue
        if depth == level:
            found.append(node.val)
        stack.append((node.right, depth + 1))
        stack.append((node.left, depth + 1))
    if not found:
        return -1
    found.sort()
    return found[len(found) // 2]
