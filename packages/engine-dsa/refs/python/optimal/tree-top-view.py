from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    if tree is None:
        return []
    view = {}
    min_col = max_col = 0
    queue = [(tree, 0)]
    head = 0
    while head < len(queue):
        node, col = queue[head]
        head += 1
        view.setdefault(col, node.val)
        min_col = min(min_col, col)
        max_col = max(max_col, col)
        if node.left:
            queue.append((node.left, col - 1))
        if node.right:
            queue.append((node.right, col + 1))
    return [view[c] for c in range(min_col, max_col + 1)]
