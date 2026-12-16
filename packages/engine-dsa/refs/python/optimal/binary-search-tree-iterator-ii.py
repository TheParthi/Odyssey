from typing import Optional


class Solution:
    def __init__(self, root: Optional[TreeNode]):
        self.seen = []
        self.at = -1
        self.stack = []
        self._push_left(root)

    def _push_left(self, node):
        while node is not None:
            self.stack.append(node)
            node = node.left

    def next(self) -> int:
        self.at += 1
        if self.at == len(self.seen):
            node = self.stack.pop()
            self.seen.append(node.val)
            self._push_left(node.right)
        return self.seen[self.at]

    def prev(self) -> int:
        self.at -= 1
        return self.seen[self.at]

    def hasPrev(self) -> bool:
        return self.at > 0

    def hasNext(self) -> bool:
        return self.at < len(self.seen) - 1 or len(self.stack) > 0
