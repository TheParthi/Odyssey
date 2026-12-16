from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], start: int) -> int:
    parent = {}
    fire = None
    stack = [tree]
    while stack:
        node = stack.pop()
        if node.val == start:
            fire = node
        for child in (node.left, node.right):
            if child is None:
                continue
            parent[child] = node
            stack.append(child)
    burnt = {fire}
    front = [fire]
    time = 0
    while True:
        nxt = []
        for node in front:
            for nb in (node.left, node.right, parent.get(node)):
                if nb is None or nb in burnt:
                    continue
                burnt.add(nb)
                nxt.append(nb)
        if not nxt:
            return time
        front = nxt
        time += 1
