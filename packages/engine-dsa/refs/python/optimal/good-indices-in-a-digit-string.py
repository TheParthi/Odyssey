from typing import List


def solve(s: str) -> List[int]:
    good = []
    for i in range(len(s)):
        t = str(i)
        start = i - len(t) + 1
        if start >= 0 and s[start:i + 1] == t:
            good.append(i)
    return good
