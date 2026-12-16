from typing import List, Optional


def solve(root: Optional[TreeNode], u: int) -> Optional[int]:
    levels: List[List[int]] = []
    queue = [root]
    while queue:
        levels.append([n.val for n in queue])
        nxt = []
        for node in queue:
            if node.left is not None:
                nxt.append(node.left)
            if node.right is not None:
                nxt.append(node.right)
        queue = nxt
    for row in levels:
        if u in row:
            at = row.index(u)
            return row[at + 1] if at + 1 < len(row) else None
    return None
