from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> int:
    def is_bst(node, lo, hi):
        if node is None:
            return True
        if node.val <= lo or node.val >= hi:
            return False
        return is_bst(node.left, lo, node.val) and is_bst(node.right, node.val, hi)

    def size(node):
        return 0 if node is None else 1 + size(node.left) + size(node.right)

    best = 0

    def visit(node):
        nonlocal best
        if node is None:
            return
        if is_bst(node, float('-inf'), float('inf')):
            best = max(best, size(node))
        visit(node.left)
        visit(node.right)

    visit(tree)
    return best
