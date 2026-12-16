from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> Optional[TreeNode]:
    parent = None
    node = tree
    while node and node.val != key:
        parent = node
        node = node.left if key < node.val else node.right
    top = tree
    if node:
        if node.left and node.right:
            parent = node
            s = node.right
            while s.left:
                parent = s
                s = s.left
            node.val = s.val
            node = s
        child = node.left if node.left else node.right
        if parent is None:
            top = child
        elif parent.left is node:
            parent.left = child
        else:
            parent.right = child
    return top
