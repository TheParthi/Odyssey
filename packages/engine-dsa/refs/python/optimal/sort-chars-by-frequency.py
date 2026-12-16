from typing import List


def solve(s: str) -> List[str]:
    count = [0] * 26
    for ch in s:
        count[ord(ch) - 97] += 1
    out = []
    for f in range(len(s), 0, -1):
        for c in range(26):
            if count[c] == f:
                out.append(chr(97 + c))
    return out
