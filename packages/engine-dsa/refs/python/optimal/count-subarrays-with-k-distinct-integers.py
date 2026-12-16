from typing import List


def solve(nums: List[int], k: int, m: int) -> int:
    pos = {}
    in_big = {}
    in_small = {}
    lo = mid = 0
    total = 0
    for r, v in enumerate(nums):
        pos.setdefault(v, []).append(r)
        in_big[v] = in_big.get(v, 0) + 1
        in_small[v] = in_small.get(v, 0) + 1
        while len(in_big) > k:
            u = nums[lo]
            in_big[u] -= 1
            if in_big[u] == 0:
                del in_big[u]
            lo += 1
        while len(in_small) > k - 1:
            u = nums[mid]
            in_small[u] -= 1
            if in_small[u] == 0:
                del in_small[u]
            mid += 1
        if len(in_big) < k:
            continue
        limit = mid - 1
        for u in in_big:
            p = pos[u]
            limit = min(limit, p[len(p) - m] if len(p) >= m else -1)
        if limit >= lo:
            total += limit - lo + 1
    return total
