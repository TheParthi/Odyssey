from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    chosen = []

    def count(i):
        if i == n:
            return 1
        ways = count(i + 1)
        if (nums[i] - k) not in chosen and (nums[i] + k) not in chosen:
            chosen.append(nums[i])
            ways += count(i + 1)
            chosen.pop()
        return ways

    return count(0)
