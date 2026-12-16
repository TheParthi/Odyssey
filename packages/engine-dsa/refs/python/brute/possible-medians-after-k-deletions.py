from typing import List


def solve(nums: List[int], K: int) -> List[int]:
    n = len(nums)
    keep = n - K
    found = set()
    for mask in range(1 << n):
        kept = [nums[i] for i in range(n) if (mask >> i) & 1]
        if len(kept) != keep:
            continue
        kept.sort()
        found.add(kept[(keep + 1) // 2 - 1])
    return sorted(found)
