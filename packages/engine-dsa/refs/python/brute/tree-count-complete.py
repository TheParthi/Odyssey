from typing import Any, List, Optional

def solve(tree: List[int]) -> int:
    def count(i):
        if i >= len(tree):
            return 0
        return 1 + count(2 * i + 1) + count(2 * i + 2)

    return count(0)
