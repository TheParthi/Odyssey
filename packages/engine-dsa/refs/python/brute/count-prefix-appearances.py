from typing import List


def solve(s: str) -> List[int]:
    n = len(s)
    cnt = [0] * n
    for j in range(n):
        length = 0
        while j + length < n and s[j + length] == s[length]:
            cnt[length] += 1
            length += 1
    return cnt
