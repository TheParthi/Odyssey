from typing import List


def solve(n: int) -> List[str]:
    return ["*" * (r + 1) for r in range(n)]
