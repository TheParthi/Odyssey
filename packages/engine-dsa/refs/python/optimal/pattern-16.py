from typing import List


def solve(n: int) -> List[str]:
    return [chr(65 + r) * (r + 1) for r in range(n)]
