from typing import List


def solve(words: List[str]) -> int:
    best = 0
    n = len(words)
    for i in range(n):
        for j in range(i + 1, n):
            if words[i] != words[j] and j - i + 1 > best:
                best = j - i + 1
    return best
