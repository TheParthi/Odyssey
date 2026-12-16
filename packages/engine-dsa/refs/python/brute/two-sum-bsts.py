from typing import Optional


def solve(root1: Optional[TreeNode], root2: Optional[TreeNode], target: int) -> bool:
    def collect(node, out):
        stack = [node]
        while stack:
            n = stack.pop()
            if n is None:
                continue
            out.append(n.val)
            stack.append(n.right)
            stack.append(n.left)

    a, b = [], []
    collect(root1, a)
    collect(root2, b)
    for x in a:
        for y in b:
            if x + y == target:
                return True
    return False
