from typing import List


def solve(nums: List[int], k: int) -> int:
    if k == 0:
        return len(nums)
    a = sorted(nums)
    limit = a[len(a) - k]
    count = 0
    while count < len(a) and a[count] < limit:
        count += 1
    return count
