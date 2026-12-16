from typing import List, Optional


def solve(root: Optional[TreeNode]) -> List[List[int]]:
    out = []
    gone = set()
    while id(root) not in gone:
        rnd = []
        stack = [root]
        while stack:
            node = stack.pop()
            left = node.left is not None and id(node.left) not in gone
            right = node.right is not None and id(node.right) not in gone
            if not left and not right:
                gone.add(id(node))
                rnd.append(node.val)
            if right:
                stack.append(node.right)
            if left:
                stack.append(node.left)
        out.append(rnd)
    return out
