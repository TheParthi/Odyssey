from typing import List


def solve(values: List[int], m: int, n: int) -> List[int]:
    out = []
    i = 0
    while i < len(values):
        out.extend(values[i:i + m])
        i += m + n
    return out
