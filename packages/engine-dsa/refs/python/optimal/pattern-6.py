from typing import List


def solve(n: int) -> List[str]:
    return ["".join(str(i) for i in range(1, n - r + 1)) for r in range(n)]
