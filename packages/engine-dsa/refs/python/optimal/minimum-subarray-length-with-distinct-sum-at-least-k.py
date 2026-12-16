from typing import List


def solve(nums: List[int], k: int) -> int:
    count = {}
    total = 0
    left = 0
    best = -1
    for right, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        if count[x] == 1:
            total += x
        while total >= k:
            if best == -1 or right - left + 1 < best:
                best = right - left + 1
            y = nums[left]
            count[y] -= 1
            if count[y] == 0:
                del count[y]
                total -= y
            left += 1
    return best
