from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    lo = tree
    while lo.left:
        lo = lo.left
    hi = tree
    while hi.right:
        hi = hi.right
    return [lo.val, hi.val]
