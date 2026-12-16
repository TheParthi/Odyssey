from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[int]:
    out = [root.val]
    right = []
    order = []
    stack = [root]
    while stack:
        node = stack.pop()
        order.append(node)
        if node.right is not None:
            stack.append(node.right)
        if node.left is not None:
            stack.append(node.left)
    for node in order[1:]:
        on_left = False
        e = root.left
        while e is not None:
            if e is node:
                on_left = True
            e = e.left if e.left is not None else e.right
        on_right = False
        e = root.right
        while e is not None:
            if e is node:
                on_right = True
            e = e.right if e.right is not None else e.left
        if on_left or (node.left is None and node.right is None):
            out.append(node.val)
        elif on_right:
            right.append(node.val)
    return out + right[::-1]
