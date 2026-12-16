import sys
from typing import Optional


def solve(root: Optional[TreeNode]) -> Optional[TreeNode]:
    sys.setrecursionlimit(10000)

    def depth_of(target):
        level = [root]
        depth = 0
        while not any(n is target for n in level):
            nxt = []
            for n in level:
                if n.left is not None:
                    nxt.append(n.left)
                if n.right is not None:
                    nxt.append(n.right)
            level = nxt
            depth += 1
        return depth

    def cut(node):
        if node is None:
            return None
        gap = -1 if node.right is None else depth_of(node.right) - depth_of(node)
        if gap == 0:
            return None
        node.left = cut(node.left)
        node.right = cut(node.right)
        return node

    return cut(root)
