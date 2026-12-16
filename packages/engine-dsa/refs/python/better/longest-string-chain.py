import sys
from typing import List


def solve(words: List[str]) -> int:
    w = sorted(words, key=len)

    def is_pred(a: str, b: str) -> bool:
        return len(a) + 1 == len(b) and any(b[:k] + b[k + 1:] == a for k in range(len(b)))

    dp = [1] * len(w)
    ans = 1
    for i in range(len(w)):
        for j in range(i):
            if is_pred(w[j], w[i]):
                dp[i] = max(dp[i], dp[j] + 1)
        ans = max(ans, dp[i])
    return ans
