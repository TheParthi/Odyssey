import sys
from typing import Any, List, Optional

def solve(values: List[int]) -> int:
    sys.setrecursionlimit(10000 + 10 * len(values))

    def count_from(at: int) -> int:
        if at >= len(values):
            return 0
        return 1 + count_from(at + 1)

    return count_from(0)
