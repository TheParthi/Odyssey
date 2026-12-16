from typing import List


def solve(nums: List[int], t: int) -> int:
    time = 0
    made = 0
    while made < t:
        time += 1
        made = 0
        for k in nums:
            made += time // k
    return time
