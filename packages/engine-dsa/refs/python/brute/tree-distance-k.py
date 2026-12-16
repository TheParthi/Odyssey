from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], target: int, k: int) -> List[int]:
    to_target = []

    def find(node):
        if node is None:
            return False
        to_target.append(node)
        if node.val == target or find(node.left) or find(node.right):
            return True
        to_target.pop()
        return False

    find(tree)
    out = []
    path = []

    def walk(node):
        if node is None:
            return
        path.append(node)
        c = 0
        while c < len(path) and c < len(to_target) and path[c] is to_target[c]:
            c += 1
        if len(path) - c + len(to_target) - c == k:
            out.append(node.val)
        walk(node.left)
        walk(node.right)
        path.pop()

    walk(tree)
    return sorted(out)
