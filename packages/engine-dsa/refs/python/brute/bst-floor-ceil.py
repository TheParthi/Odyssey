from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> List[int]:
    vals = []

    def walk(node):
        if node is None:
            return
        walk(node.left)
        vals.append(node.val)
        walk(node.right)

    walk(tree)
    floor, ceil = -1, -1
    for v in vals:
        if v <= key:
            floor = v
        if v >= key and ceil == -1:
            ceil = v
    return [floor, ceil]
