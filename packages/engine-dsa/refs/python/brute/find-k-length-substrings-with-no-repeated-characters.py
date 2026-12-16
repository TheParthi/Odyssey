from typing import Any, List, Optional


def solve(s: str, k: int) -> int:
    ans = 0
    for i in range(len(s) - k + 1):
        seen = set()
        for j in range(i, i + k):
            seen.add(s[j])
        if len(seen) == k:
            ans += 1
    return ans
