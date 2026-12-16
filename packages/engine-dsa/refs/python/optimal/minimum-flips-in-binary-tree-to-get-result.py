from typing import Optional


def solve(root: Optional[TreeNode], result: bool) -> int:
    def cost(node):
        if node.val <= 1:
            return (1, 0) if node.val == 1 else (0, 1)
        if node.val == 5:
            o = cost(node.right if node.left is None else node.left)
            return (o[1], o[0])
        l = cost(node.left)
        r = cost(node.right)
        if node.val == 2:
            return (l[0] + r[0], min(l[1] + r[1], l[0] + r[1], l[1] + r[0]))
        if node.val == 3:
            return (min(l[0] + r[0], l[0] + r[1], l[1] + r[0]), l[1] + r[1])
        return (min(l[0] + r[0], l[1] + r[1]), min(l[0] + r[1], l[1] + r[0]))

    both = cost(root)
    return both[1] if result else both[0]
