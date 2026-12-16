from typing import List


def solve(preorder: List[int]) -> bool:
    # Explicit stack of (lo, hi) segments instead of recursion, same splits.
    todo = [(0, len(preorder))]
    while todo:
        lo, hi = todo.pop()
        if lo >= hi:
            continue
        root = preorder[lo]
        j = lo + 1
        while j < hi and preorder[j] < root:
            j += 1
        for k in range(j, hi):
            if preorder[k] < root:
                return False
        todo.append((j, hi))
        todo.append((lo + 1, j))
    return True
