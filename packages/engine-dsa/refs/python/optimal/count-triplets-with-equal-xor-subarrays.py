from typing import List


def solve(arr: List[int]) -> int:
    cnt = {0: 1}
    sm = {0: 0}
    x = total = 0
    for t in range(1, len(arr) + 1):
        x ^= arr[t - 1]
        c = cnt.get(x, 0)
        s = sm.get(x, 0)
        total += c * (t - 1) - s
        cnt[x] = c + 1
        sm[x] = s + t
    return total
