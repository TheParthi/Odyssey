from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], k: int) -> List[int]:
    def kth(first, second):
        stack = []
        node = tree
        count = 0
        while node or stack:
            if node:
                stack.append(node)
                node = getattr(node, first)
            else:
                node = stack.pop()
                count += 1
                if count == k:
                    return node.val
                node = getattr(node, second)
        return -1
    return [kth('left', 'right'), kth('right', 'left')]
