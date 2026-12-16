from typing import Optional


def solve(root: Optional[TreeNode], k: int) -> int:
    def collect(node, out):
        stack = [node]
        while stack:
            n = stack.pop()
            if n is None:
                continue
            out.append(n.val)
            stack.append(n.right)
            stack.append(n.left)
        return out

    count = 0
    stack = [root] if root is not None else []
    while stack:
        node = stack.pop()
        values = collect(node, [])
        smaller = sum(1 for x in values if x < node.val)
        if smaller >= k:
            count += 1
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    return count
