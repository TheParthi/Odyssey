from typing import List


def solve(text: str, pattern: str) -> List[int]:
    s = pattern + '$' + text
    m = len(pattern)
    z = [0] * len(s)
    res = []
    l = r = 0
    for i in range(1, len(s)):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
        if z[i] == m:
            res.append(i - m - 1)
    return res
