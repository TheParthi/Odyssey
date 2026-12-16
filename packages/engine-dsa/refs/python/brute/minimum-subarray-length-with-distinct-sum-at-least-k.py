from typing import List


def solve(nums: List[int], k: int) -> int:
    best = -1
    for i in range(len(nums)):
        seen = set()
        total = 0
        for j in range(i, len(nums)):
            if nums[j] not in seen:
                seen.add(nums[j])
                total += nums[j]
            if total >= k:
                if best == -1 or j - i + 1 < best:
                    best = j - i + 1
                break
    return best
