from typing import List


def solve(n: int) -> List[str]:
    return [str(r + 1) * (r + 1) for r in range(n)]
