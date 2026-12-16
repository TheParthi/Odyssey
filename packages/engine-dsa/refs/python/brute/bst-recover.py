from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    order = []

    def walk(node):
        if node is None:
            return
        walk(node.left)
        order.append(node)
        walk(node.right)

    walk(tree)
    vals = sorted(n.val for n in order)
    for n, v in zip(order, vals):
        n.val = v
    return tree
