from typing import List


def solve(arr: List[int]) -> List[int]:
    freq = {}
    for x in arr:
        freq[x] = freq.get(x, 0) + 1
    out = []
    for key in sorted(freq, key=lambda k: (-freq[k], k)):
        out.extend([key] * freq[key])
    return out
