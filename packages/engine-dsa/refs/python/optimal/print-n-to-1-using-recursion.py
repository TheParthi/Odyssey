from typing import Any, List, Optional

def solve(n: int) -> List[int]:
    out = []
    def down(k):
        if k == 0:
            return
        out.append(k)
        down(k - 1)
    down(n)
    return out
