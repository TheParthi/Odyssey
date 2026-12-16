from typing import Any, List, Optional

class _Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def solve(a: int, b: int) -> bool:
    a, b = int(a), int(b)

    def walk(node, kind, out):
        if node is None:
            return out
        if kind == 1:
            out.append(node.val)
        walk(node.left, kind, out)
        if kind == 2:
            out.append(node.val)
        walk(node.right, kind, out)
        if kind == 3:
            out.append(node.val)
        return out

    seen = set()
    for top in (1, 2):
        for side in ('left', 'right'):
            root = _Node(top)
            setattr(root, side, _Node(3 - top))
            key = (tuple(walk(root, a, [])), tuple(walk(root, b, [])))
            if key in seen:
                return False
            seen.add(key)
    return True
