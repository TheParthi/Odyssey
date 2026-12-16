from typing import Any, List, Optional


def solve(n: int) -> List[int]:
    def down(k):
        if k == 0:
            return []
        rest = down(k - 1)
        return [k] + rest

    return down(n)
