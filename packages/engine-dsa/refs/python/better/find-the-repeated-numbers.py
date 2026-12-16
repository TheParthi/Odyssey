from typing import List


def solve(nums: List[int]) -> List[int]:
    seen = set()
    twice: List[int] = []
    for x in nums:
        if x in seen:
            twice.append(x)
        else:
            seen.add(x)
    return twice
