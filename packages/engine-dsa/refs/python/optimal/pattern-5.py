from typing import List


def solve(n: int) -> List[str]:
    return ["*" * (n - r) for r in range(n)]
