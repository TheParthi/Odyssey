from typing import List


def solve(nums: List[int], k: int) -> int:
    seen = {0: 1}
    prefix = 0
    count = 0
    for x in nums:
        prefix += x
        rem = prefix % k
        count += seen.get(rem, 0)
        seen[rem] = seen.get(rem, 0) + 1
    return count
