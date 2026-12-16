from typing import List


def solve(s: str) -> int:
    seen = {''}
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            seen.add(s[i:j])
    return len(seen)
