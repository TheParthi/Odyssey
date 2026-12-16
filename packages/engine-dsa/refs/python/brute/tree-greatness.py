from typing import Optional


def solve(root: Optional[TreeNode]) -> int:
    best = float("-inf")
    node_stack = [root]
    path_stack = [[root.val]]
    while node_stack:
        node = node_stack.pop()
        path = path_stack.pop()
        score = 0
        for k in range(len(path)):
            score += (k + 1) * path[len(path) - 1 - k]
        if score > best:
            best = score
        if node.left is not None:
            node_stack.append(node.left)
            path_stack.append(path + [node.left.val])
        if node.right is not None:
            node_stack.append(node.right)
            path_stack.append(path + [node.right.val])
    return best
