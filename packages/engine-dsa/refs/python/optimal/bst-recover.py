from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    prev = first = middle = last = None

    def walk(node):
        nonlocal prev, first, middle, last
        if node is None:
            return
        walk(node.left)
        if prev is not None and prev.val > node.val:
            if first is None:
                first = prev
                middle = node
            else:
                last = node
        prev = node
        walk(node.right)

    walk(tree)
    second = middle if last is None else last
    first.val, second.val = second.val, first.val
    return tree
