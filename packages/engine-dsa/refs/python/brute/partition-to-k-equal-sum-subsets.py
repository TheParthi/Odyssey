from typing import List


def solve(nums: List[int], k: int) -> bool:
    total = sum(nums)
    if total % k != 0:
        return False
    target = total // k
    if max(nums) > target:
        return False
    buckets = [0] * k

    def place(idx: int) -> bool:
        if idx == len(nums):
            return True
        for b in range(k):
            if buckets[b] + nums[idx] <= target:
                buckets[b] += nums[idx]
                done = place(idx + 1)
                buckets[b] -= nums[idx]
                if done:
                    return True
        return False

    return place(0)
