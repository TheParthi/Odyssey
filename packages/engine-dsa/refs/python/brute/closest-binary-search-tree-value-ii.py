from typing import List, Optional


def solve(root: Optional[TreeNode], target: float, k: int) -> List[int]:
    vals = []
    stack = [root] if root is not None else []
    while stack:
        node = stack.pop()
        vals.append(node.val)
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    vals.sort(key=lambda a: (abs(a - target), a))
    pick = vals[:k]
    pick.sort()
    return pick
