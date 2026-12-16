from typing import List


def solve(nums: List[int]) -> int:
    cnt = []
    for x in nums:
        v = x
        b = 0
        while v > 0:
            if b == len(cnt):
                cnt.append(0)
            cnt[b] += v % 2
            v //= 2
            b += 1
    ans = 0
    b = 0
    while b < len(cnt):
        if cnt[b] > 0:
            ans += 1 << b
        if cnt[b] > 1:
            if b + 1 == len(cnt):
                cnt.append(0)
            cnt[b + 1] += cnt[b] // 2
        b += 1
    return ans
