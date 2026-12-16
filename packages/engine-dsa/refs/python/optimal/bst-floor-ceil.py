from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> List[int]:
    floor, ceil = -1, -1
    node = tree
    while node:
        if node.val == key:
            return [key, key]
        if node.val < key:
            floor = node.val
            node = node.right
        else:
            ceil = node.val
            node = node.left
    return [floor, ceil]
