from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> bool:
    def all_of(node, test):
        if node is None:
            return True
        return test(node.val) and all_of(node.left, test) and all_of(node.right, test)

    def check(node):
        if node is None:
            return True
        if not all_of(node.left, lambda v: v < node.val):
            return False
        if not all_of(node.right, lambda v: v > node.val):
            return False
        return check(node.left) and check(node.right)

    return check(tree)
