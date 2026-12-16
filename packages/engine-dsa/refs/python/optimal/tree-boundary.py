from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []
    if tree is None:
        return out
    def is_leaf(n):
        return n.left is None and n.right is None
    if not is_leaf(tree):
        out.append(tree.val)
    cur = tree.left
    while cur:
        if not is_leaf(cur):
            out.append(cur.val)
        cur = cur.left if cur.left else cur.right
    def leaves(node):
        if node is None:
            return
        if is_leaf(node):
            out.append(node.val)
        leaves(node.left)
        leaves(node.right)
    leaves(tree)
    right = []
    cur = tree.right
    while cur:
        if not is_leaf(cur):
            right.append(cur.val)
        cur = cur.right if cur.right else cur.left
    out.extend(reversed(right))
    return out
