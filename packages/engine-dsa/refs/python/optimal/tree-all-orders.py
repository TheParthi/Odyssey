from typing import Any, List, Optional


def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    pre, ino, post = [], [], []
    if tree is None:
        return [ino, pre, post]
    stack = [[tree, 1]]
    while stack:
        top = stack[-1]
        node = top[0]
        if top[1] == 1:
            pre.append(node.val)
            top[1] = 2
            if node.left is not None:
                stack.append([node.left, 1])
        elif top[1] == 2:
            ino.append(node.val)
            top[1] = 3
            if node.right is not None:
                stack.append([node.right, 1])
        else:
            post.append(node.val)
            stack.pop()
    return [ino, pre, post]
