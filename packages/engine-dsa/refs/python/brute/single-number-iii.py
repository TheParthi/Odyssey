from typing import List


def solve(nums: List[int]) -> List[int]:
    count = {}
    for v in nums:
        count[v] = count.get(v, 0) + 1
    return sorted(v for v, c in count.items() if c == 1)
