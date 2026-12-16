from typing import List


def _jsmod(a, b):
    r = abs(a) % abs(b)
    return -r if a < 0 else r


def solve(nums: List[int], d: int) -> int:
    cnt = {}
    count = 0
    n = len(nums)
    for j in range(n):
        for k in range(j + 1, n):
            need = _jsmod(d - _jsmod(nums[j] + nums[k], d), d)
            count += cnt.get(need, 0)
        r = _jsmod(nums[j], d)
        cnt[r] = cnt.get(r, 0) + 1
    return count
