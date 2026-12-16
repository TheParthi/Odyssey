from typing import List


def solve(n: int) -> List[str]:
    return ["*" * (r + 1 if r < n else 2 * n - 1 - r) for r in range(2 * n - 1)]
