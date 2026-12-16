from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> List[str]:
    leaves = []

    def collect(node):
        if node is None:
            return
        if node.left is None and node.right is None:
            leaves.append(node)
        collect(node.left)
        collect(node.right)

    def find(node, leaf):
        if node is None:
            return None
        if node is leaf:
            return str(node.val)
        below = find(node.left, leaf)
        if below is None:
            below = find(node.right, leaf)
        if below is None:
            return None
        return str(node.val) + '->' + below

    collect(root)
    return [find(root, leaf) for leaf in leaves]
