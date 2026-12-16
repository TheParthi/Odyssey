from typing import Any, List, Optional

def solve(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    def write(node, parts):
        if node is None:
            parts.append('#')
            return
        parts.append(str(node.val))
        write(node.left, parts)
        write(node.right, parts)

    a, b = [], []
    write(p, a)
    write(q, b)
    return ','.join(a) == ','.join(b)
