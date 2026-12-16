from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> List[int]:
    pred, succ = -1, -1
    node = tree
    while node:
        if node.val < key:
            pred = node.val
            node = node.right
        else:
            node = node.left
    node = tree
    while node:
        if node.val > key:
            succ = node.val
            node = node.left
        else:
            node = node.right
    return [pred, succ]
