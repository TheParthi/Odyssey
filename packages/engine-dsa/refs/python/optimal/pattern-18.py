from typing import List


def solve(n: int) -> List[str]:
    return ["".join(chr(65 + n - 1 - r + i) for i in range(r + 1)) for r in range(n)]
