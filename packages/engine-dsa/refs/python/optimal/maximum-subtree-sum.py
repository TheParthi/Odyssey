from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    best = [None, -1, 0]

    def total(node):
        if node is None:
            return 0
        here = node.val + total(node.left) + total(node.right)
        if best[0] is None or here > best[0] or (here == best[0] and node.id < best[1]):
            best[0], best[1], best[2] = here, node.id, node.val
        return here

    total(root)
    return [best[2], best[0]]
