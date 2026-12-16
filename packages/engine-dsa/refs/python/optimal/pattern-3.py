from typing import List


def solve(n: int) -> List[str]:
    return ["".join(str(i) for i in range(1, r + 2)) for r in range(n)]
