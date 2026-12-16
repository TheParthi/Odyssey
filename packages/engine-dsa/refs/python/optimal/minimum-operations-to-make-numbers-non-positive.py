from typing import List


def solve(nums: List[int], x: int, y: int) -> int:
    lo, hi = 1, max(1, -(-max(nums) // y))
    while lo < hi:
        mid = (lo + hi) // 2
        need = 0
        for v in nums:
            if v > mid * y:
                need += -(-(v - mid * y) // (x - y))
        if need <= mid:
            hi = mid
        else:
            lo = mid + 1
    return lo
