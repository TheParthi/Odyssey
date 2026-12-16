from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], k: int) -> bool:
    seen = set()

    def walk(node):
        if node is None:
            return False
        if k - node.val in seen:
            return True
        seen.add(node.val)
        return walk(node.left) or walk(node.right)

    return walk(tree)
