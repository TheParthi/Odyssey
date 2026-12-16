from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], key: int) -> List[int]:
    vals = []

    def walk(node):
        if node is None:
            return
        walk(node.left)
        vals.append(node.val)
        walk(node.right)

    walk(tree)
    at = vals.index(key) if key in vals else -1
    pred = vals[at - 1] if at > 0 else -1
    succ = vals[at + 1] if at < len(vals) - 1 else -1
    return [pred, succ]
