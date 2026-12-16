from typing import Any, List, Optional
from collections import deque

def solve(tree: Optional[TreeNode], start: int) -> int:
    all_nodes = []
    queue = deque([tree])
    while queue:
        node = queue.popleft()
        all_nodes.append(node)
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    burnt = {id(n) for n in all_nodes if n.val == start}
    time = 0
    while len(burnt) < len(all_nodes):
        nxt = set(burnt)
        for node in all_nodes:
            kids = [c for c in (node.left, node.right) if c is not None]
            if id(node) in burnt:
                for c in kids:
                    nxt.add(id(c))
            elif any(id(c) in burnt for c in kids):
                nxt.add(id(node))
        burnt = nxt
        time += 1
    return time
