from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    seen = []

    def walk(node, depth):
        if node is None:
            return
        seen.append((depth, node.val))
        walk(node.left, depth + 1)
        walk(node.right, depth + 1)

    walk(tree, 0)
    out = []
    for depth, val in seen:
        if depth >= len(out):
            out.extend([0] * (depth + 1 - len(out)))
        out[depth] = val
    return out
