from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], k: int) -> List[int]:
    vals = []

    def walk(node):
        if node is None:
            return
        walk(node.left)
        vals.append(node.val)
        walk(node.right)

    walk(tree)
    return [vals[k - 1], vals[len(vals) - k]]
