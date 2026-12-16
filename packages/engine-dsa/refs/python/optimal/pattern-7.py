from typing import List


def solve(n: int) -> List[str]:
    return [" " * (n - r - 1) + "*" * (2 * r + 1) for r in range(n)]
