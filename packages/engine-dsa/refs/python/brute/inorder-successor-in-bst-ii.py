from typing import Optional


def solve(node: Optional[TreeNode]) -> Optional[int]:
    top = node
    while top.parent is not None:
        top = top.parent
    vals = []
    stack = []
    cur = top
    while cur is not None or stack:
        while cur is not None:
            stack.append(cur)
            cur = cur.left
        cur = stack.pop()
        vals.append(cur.val)
        cur = cur.right
    k = vals.index(node.val)
    if k + 1 < len(vals):
        return vals[k + 1]
    return None
