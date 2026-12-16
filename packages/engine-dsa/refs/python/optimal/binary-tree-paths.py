from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[str]:
    out = []

    def go(n, pre):
        if n is None:
            return
        s = str(n.val) if pre == '' else pre + '->' + str(n.val)
        if n.left is None and n.right is None:
            out.append(s)
            return
        go(n.left, s)
        go(n.right, s)

    go(root, '')
    return out
