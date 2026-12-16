from typing import Any, List, Optional

class Solution:
    def __init__(self, tree: Optional[TreeNode]):
        self.vals = []
        self.i = 0
        self._walk(tree)

    def _walk(self, node):
        if node is None:
            return
        self._walk(node.left)
        self.vals.append(node.val)
        self._walk(node.right)

    def next(self) -> int:
        v = self.vals[self.i]
        self.i += 1
        return v

    def hasNext(self) -> bool:
        return self.i < len(self.vals)
