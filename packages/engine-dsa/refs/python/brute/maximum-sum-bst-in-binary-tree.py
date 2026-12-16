from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    best = 0

    def is_bst(node, lo, hi):
        if node is None:
            return True
        if node.val <= lo or node.val >= hi:
            return False
        return is_bst(node.left, lo, node.val) and is_bst(node.right, node.val, hi)

    def total(node):
        if node is None:
            return 0
        return node.val + total(node.left) + total(node.right)

    def visit(node):
        nonlocal best
        if node is None:
            return
        if is_bst(node, float('-inf'), float('inf')):
            best = max(best, total(node))
        visit(node.left)
        visit(node.right)

    visit(root)
    return best
