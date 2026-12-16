from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> int:
    def down(node):
        if node is None:
            return 0
        return node.val + max(0, down(node.left), down(node.right))

    best = float('-inf')

    def visit(node):
        nonlocal best
        if node is None:
            return
        through = node.val + max(0, down(node.left)) + max(0, down(node.right))
        best = max(best, through)
        visit(node.left)
        visit(node.right)

    visit(tree)
    return best
