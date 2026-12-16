from typing import List


def solve(nums: List[int]) -> List[int]:
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    out = []
    for x in nums:
        if freq[x] > 1:
            out.append(x)
            freq[x] = 0
    return out
