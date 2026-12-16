import sys
from collections import deque
from typing import List, Optional


def solve(root: Optional[TreeNode], target: int) -> List[List[Optional[int]]]:
    sys.setrecursionlimit(10000)

    def insert(top, val):
        if top is None:
            return TreeNode(val)
        cur = top
        while True:
            if val < cur.val:
                if cur.left is None:
                    cur.left = TreeNode(val)
                    return top
                cur = cur.left
            else:
                if cur.right is None:
                    cur.right = TreeNode(val)
                    return top
                cur = cur.right

    def levels(top):
        out = []
        queue = deque([top])
        while queue:
            cur = queue.popleft()
            out.append(None if cur is None else cur.val)
            if cur is not None:
                queue.append(cur.left)
                queue.append(cur.right)
        while out and out[-1] is None:
            out.pop()
        return out

    small = None
    big = None
    queue = deque([root] if root is not None else [])
    while queue:
        node = queue.popleft()
        if node.val <= target:
            small = insert(small, node.val)
        else:
            big = insert(big, node.val)
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    return [levels(small), levels(big)]
