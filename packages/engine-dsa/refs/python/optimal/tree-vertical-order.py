from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    if tree is None:
        return []
    cols = {}
    min_col = max_col = 0
    level = [(tree, 0)]
    while level:
        row_cells = {}
        nxt = []
        for node, col in level:
            row_cells.setdefault(col, []).append(node.val)
            min_col = min(min_col, col)
            max_col = max(max_col, col)
            if node.left:
                nxt.append((node.left, col - 1))
            if node.right:
                nxt.append((node.right, col + 1))
        for col, vals in row_cells.items():
            cols.setdefault(col, []).extend(sorted(vals))
        level = nxt
    return [cols[c] for c in range(min_col, max_col + 1)]
