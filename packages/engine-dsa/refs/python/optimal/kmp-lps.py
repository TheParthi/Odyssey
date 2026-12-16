from typing import List


def solve(s: str) -> List[int]:
    lps = [0] * len(s)
    length, i = 0, 1
    while i < len(s):
        if s[i] == s[length]:
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            i += 1
    return lps
