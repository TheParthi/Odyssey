from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], target: int, k: int) -> List[int]:
    parent = {}
    start = None
    stack = [tree]
    while stack:
        node = stack.pop()
        if node.val == target:
            start = node
        for child in (node.left, node.right):
            if child is None:
                continue
            parent[child] = node
            stack.append(child)
    seen = {start}
    level = [start]
    d = 0
    while d < k and level:
        nxt = []
        for node in level:
            for nb in (node.left, node.right, parent.get(node)):
                if nb is None or nb in seen:
                    continue
                seen.add(nb)
                nxt.append(nb)
        level = nxt
        d += 1
    return sorted(node.val for node in level)
