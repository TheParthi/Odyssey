from typing import List


def solve(values: List[int]) -> List[int]:
    freq = {}
    for v in values:
        freq[v] = freq.get(v, 0) + 1
    return list(freq.values())
