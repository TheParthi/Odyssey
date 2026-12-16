from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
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
            return [node.val]
        below = find(node.left, leaf)
        if below is None:
            below = find(node.right, leaf)
        return None if below is None else [node.val] + below

    collect(tree)
    return [find(tree, leaf) for leaf in leaves]
