from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    vals = sorted(set(nums))
    pos = {x: j + 1 for j, x in enumerate(vals)}
    m = len(vals)
    cnt = [0] * (m + 1)
    sm = [0] * (m + 1)

    def add(p, c):
        j = p
        while j <= m:
            cnt[j] += c
            sm[j] += c * vals[p - 1]
            j += j & -j

    def below(p):
        c = s = 0
        j = p
        while j > 0:
            c += cnt[j]
            s += sm[j]
            j -= j & -j
        return c, s

    top = 1
    while top * 2 <= m:
        top *= 2

    def kth(t):
        p = 0
        step = top
        while step > 0:
            if p + step <= m and cnt[p + step] < t:
                p += step
                t -= cnt[p]
            step >>= 1
        return p + 1

    total = 0
    best = None
    for r in range(len(nums)):
        add(pos[nums[r]], 1)
        total += nums[r]
        if r >= k:
            add(pos[nums[r - k]], -1)
            total -= nums[r - k]
        if r >= k - 1:
            p = kth((k + 1) >> 1)
            med = vals[p - 1]
            c, s = below(p)
            cost = med * c - s + (total - s) - med * (k - c)
            if best is None or cost < best:
                best = cost
    return best
