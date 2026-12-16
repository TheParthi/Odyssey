from typing import List


def solve(nums: List[int]) -> int:
    def rev(x: int) -> int:
        r = 0
        while x > 0:
            r = r * 10 + x % 10
            x //= 10
        return r

    best = -1
    for i in range(len(nums)):
        target = rev(nums[i])
        for j in range(i + 1, len(nums)):
            if nums[j] == target:
                if best == -1 or j - i < best:
                    best = j - i
                break
    return best
