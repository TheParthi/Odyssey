from typing import List


def solve(n: int) -> List[int]:
    return [i for i in range(1, n + 1) if n % i == 0]
