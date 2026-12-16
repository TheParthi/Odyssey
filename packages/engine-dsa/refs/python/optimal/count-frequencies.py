from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    return [[k, v] for k, v in freq.items()]
