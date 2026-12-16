from typing import List


def solve(degrees: List[int]) -> bool:
    d = sorted(degrees, reverse=True)
    n = len(d)
    pre = [0]
    for x in d:
        pre.append(pre[-1] + x)
    if pre[n] % 2 == 1:
        return False
    j = n
    for k in range(1, n + 1):
        while j > 0 and d[j - 1] < k:
            j -= 1
        rhs = k * (k - 1) + k * max(0, j - k) + pre[n] - pre[max(j, k)]
        if pre[k] > rhs:
            return False
    return True
