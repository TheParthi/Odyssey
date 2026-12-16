from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []

    def visit(node):
        if node is None:
            return
        visit(node.left)
        visit(node.right)
        out.append(node.val)

    visit(tree)
    return out
