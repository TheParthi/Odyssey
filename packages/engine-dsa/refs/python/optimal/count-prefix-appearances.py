from typing import List


def solve(s: str) -> List[int]:
    n = len(s)
    if n == 0:
        return []
    z = [0] * n
    z[0] = n
    l = r = 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    cnt = [0] * (n + 2)
    for k in range(n):
        cnt[z[k]] += 1
    for length in range(n - 1, 0, -1):
        cnt[length] += cnt[length + 1]
    return cnt[1:n + 1]
