from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007

    def pick(i: int, total: int) -> int:
        if i == len(nums):
            return 1 if total % 2 == 1 else 0
        return (pick(i + 1, total) + pick(i + 1, total + nums[i])) % MOD

    return pick(0, 0)
