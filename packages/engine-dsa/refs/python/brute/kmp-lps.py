from typing import List


def solve(s: str) -> List[int]:
    lps = [0] * len(s)
    for i in range(1, len(s)):
        for k in range(i, 0, -1):
            if s[:k] == s[i - k + 1:i + 1]:
                lps[i] = k
                break
    return lps
