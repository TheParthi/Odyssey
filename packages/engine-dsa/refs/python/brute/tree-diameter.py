from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> int:
    def height(node):
        if node is None:
            return 0
        return 1 + max(height(node.left), height(node.right))

    best = 0

    def visit(node):
        nonlocal best
        if node is None:
            return
        best = max(best, height(node.left) + height(node.right))
        visit(node.left)
        visit(node.right)

    visit(tree)
    return best
