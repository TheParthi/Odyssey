from typing import Optional


class Solution:
    def __init__(self, root: Optional[TreeNode]):
        self.vals = []
        self.at = -1
        stack = []
        node = root
        while node is not None or stack:
            while node is not None:
                stack.append(node)
                node = node.left
            node = stack.pop()
            self.vals.append(node.val)
            node = node.right

    def next(self) -> int:
        self.at += 1
        return self.vals[self.at]

    def prev(self) -> int:
        self.at -= 1
        return self.vals[self.at]

    def hasPrev(self) -> bool:
        return self.at > 0

    def hasNext(self) -> bool:
        return self.at < len(self.vals) - 1
