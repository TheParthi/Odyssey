from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    nodes = []
    vals = []
    stack = [root] if root is not None else []
    while stack:
        node = stack.pop()
        nodes.append(node)
        vals.append(node.val)
        if node.left is not None:
            stack.append(node.left)
        if node.right is not None:
            stack.append(node.right)
    for i in range(len(nodes)):
        s = 0
        for j in range(len(vals)):
            if vals[j] >= vals[i]:
                s += vals[j]
        nodes[i].val = s
    return root
