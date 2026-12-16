from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    order = []

    def pre(node):
        if node is None:
            return
        order.append(node)
        pre(node.left)
        pre(node.right)

    pre(tree)
    for i, node in enumerate(order):
        node.left = None
        node.right = order[i + 1] if i + 1 < len(order) else None
    return tree
