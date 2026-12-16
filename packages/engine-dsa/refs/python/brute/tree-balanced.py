from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> bool:
    def height(node):
        if node is None:
            return 0
        return 1 + max(height(node.left), height(node.right))

    def balanced(node):
        if node is None:
            return True
        if abs(height(node.left) - height(node.right)) > 1:
            return False
        return balanced(node.left) and balanced(node.right)

    return balanced(tree)
