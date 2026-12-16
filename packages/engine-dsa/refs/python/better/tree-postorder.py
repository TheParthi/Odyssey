from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    out = []
    if tree is None:
        return out
    s1 = [tree]
    s2 = []
    while s1:
        node = s1.pop()
        s2.append(node)
        if node.left is not None:
            s1.append(node.left)
        if node.right is not None:
            s1.append(node.right)
    while s2:
        out.append(s2.pop().val)
    return out
