from typing import List


def solve(s: str) -> List[int]:
    good: List[int] = []
    for i in range(len(s)):
        t = str(i)
        for st in range(0, len(s) - len(t) + 1):
            if s[st:st + len(t)] == t and st + len(t) - 1 == i:
                good.append(i)
    return good
