from typing import List


def solve(nums: List[int], k: int) -> int:
    cnt = [0] * 32
    cur = left = total = 0
    for right, x in enumerate(nums):
        cur |= x
        b = 0
        while (1 << b) <= x:
            if (x >> b) & 1:
                cnt[b] += 1
            b += 1
        while cur > k:
            y = nums[left]
            b = 0
            while (1 << b) <= y:
                if (y >> b) & 1:
                    cnt[b] -= 1
                    if cnt[b] == 0:
                        cur &= ~(1 << b)
                b += 1
            left += 1
        total += right - left + 1
    return total
