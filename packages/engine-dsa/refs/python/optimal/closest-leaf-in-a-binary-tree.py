from typing import Any, List, Optional


def solve(root: Optional[TreeNode], k: int) -> int:
    by_val = {}
    up = {}

    def link(node, parent_val):
        if node is None:
            return
        by_val[node.val] = node
        up[node.val] = parent_val
        link(node.left, node.val)
        link(node.right, node.val)

    link(root, None)
    seen = {k}
    level = [k]
    while level:
        leaves = [x for x in level if by_val[x].left is None and by_val[x].right is None]
        if leaves:
            return min(leaves)
        nxt = []
        for v in level:
            n = by_val[v]
            for w in (n.left.val if n.left else None, n.right.val if n.right else None, up[v]):
                if w is not None and w not in seen:
                    seen.add(w)
                    nxt.append(w)
        level = nxt
    return -1
