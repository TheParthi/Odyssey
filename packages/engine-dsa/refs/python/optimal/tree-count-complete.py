from typing import Any, List, Optional

def solve(tree: List[int]) -> int:
    n = len(tree)

    def count(i):
        if i >= n:
            return 0
        lh = 0
        j = i
        while j < n:
            lh += 1
            j = 2 * j + 1
        rh = 0
        j = i
        while j < n:
            rh += 1
            j = 2 * j + 2
        if lh == rh:
            return 2 ** lh - 1
        return 1 + count(2 * i + 1) + count(2 * i + 2)

    return count(0)
