import sys
from typing import List


def solve(words: List[str]) -> int:
    sys.setrecursionlimit(10000)

    def is_pred(a: str, b: str) -> bool:
        return len(a) + 1 == len(b) and any(b[:k] + b[k + 1:] == a for k in range(len(b)))

    def chain(i: int) -> int:
        best = 1
        for j in range(len(words)):
            if is_pred(words[j], words[i]):
                best = max(best, 1 + chain(j))
        return best

    ans = 0
    for i in range(len(words)):
        ans = max(ans, chain(i))
    return ans
