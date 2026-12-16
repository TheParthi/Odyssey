from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []

    def visit(node):
        if node is None:
            return
        out.append(node.val)
        visit(node.left)
        visit(node.right)

    visit(tree)
    return out
