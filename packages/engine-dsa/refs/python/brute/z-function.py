from typing import List


def solve(text: str, pattern: str) -> List[int]:
    s = pattern + '$' + text
    m = len(pattern)
    z = [0] * len(s)
    res: List[int] = []
    for i in range(1, len(s)):
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if z[i] == m:
            res.append(i - m - 1)
    return res
