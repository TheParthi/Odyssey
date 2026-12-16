from typing import Any, List, Optional

import sys
sys.setrecursionlimit(10000)

def solve(tree: Optional[TreeNode]) -> int:
    best = 0

    def info(node):
        nonlocal best
        if node is None:
            return True, float('inf'), float('-inf'), 0
        l_ok, l_min, l_max, l_size = info(node.left)
        r_ok, r_min, r_max, r_size = info(node.right)
        if l_ok and r_ok and l_max < node.val < r_min:
            size = l_size + r_size + 1
            best = max(best, size)
            return True, min(l_min, node.val), max(r_max, node.val), size
        return False, 0, 0, 0

    info(tree)
    return best
