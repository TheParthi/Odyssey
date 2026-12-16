from collections import Counter
from typing import List


def solve(nums: List[int]) -> int:
    freq = Counter(nums)
    how_many = Counter(freq.values())
    for x in nums:
        if how_many[freq[x]] == 1:
            return x
    return -1
