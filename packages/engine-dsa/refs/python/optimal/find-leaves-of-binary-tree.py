from typing import Any, List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    out = []

    def height(node):
        if node is None:
            return -1
        h = max(height(node.left), height(node.right)) + 1
        if h == len(out):
            out.append([])
        out[h].append(node.val)
        return h

    height(root)
    return out
