from typing import List


def solve(s: List[str]) -> List[str]:
    out = []
    for i in range(len(s) - 1, -1, -1):
        out.append(s[i])
    for i in range(len(s)):
        s[i] = out[i]
    return s
