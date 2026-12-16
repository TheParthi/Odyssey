from typing import List, Optional


def solve(root: Optional[TreeNode], targetSum: int) -> List[List[int]]:
    out, path = [], []

    def go(n, left):
        if n is None:
            return
        path.append(n.val)
        left -= n.val
        if n.left is None and n.right is None:
            if left == 0:
                out.append(path[:])
        else:
            go(n.left, left)
            go(n.right, left)
        path.pop()

    go(root, targetSum)
    return out
