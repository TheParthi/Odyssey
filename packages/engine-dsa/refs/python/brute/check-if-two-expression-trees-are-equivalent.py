import sys
from typing import List, Optional


def solve(root1: Optional[TreeNode], root2: Optional[TreeNode]) -> bool:
    sys.setrecursionlimit(100000)

    def collect(node, out: List[str]) -> None:
        if node.val == "+":
            collect(node.left, out)
            collect(node.right, out)
        else:
            out.append(node.val)

    a: List[str] = []
    b: List[str] = []
    collect(root1, a)
    collect(root2, b)
    a.sort()
    b.sort()
    return "".join(a) == "".join(b)
