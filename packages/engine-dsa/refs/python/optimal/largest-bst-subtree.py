from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    best = 0
    inf = float('inf')

    def walk(node):
        nonlocal best
        if node is None:
            return (True, 0, inf, -inf)
        l = walk(node.left)
        r = walk(node.right)
        if l[0] and r[0] and l[3] < node.val < r[2]:
            size = l[1] + r[1] + 1
            best = max(best, size)
            return (True, size, min(l[2], node.val), max(r[3], node.val))
        return (False, 0, 0, 0)

    walk(root)
    return best
