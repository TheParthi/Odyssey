from collections import Counter
from typing import List


def solve(nums: List[int]) -> int:
    counts = Counter(nums).values()
    return max(counts) + min(counts)
