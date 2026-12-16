from typing import List


def solve(words: List[str]) -> int:
    n = len(words)
    best = 0
    for j in range(n - 1, 0, -1):
        if words[j] != words[0]:
            best = j + 1
            break
    for i in range(n - 1):
        if words[i] != words[n - 1]:
            best = max(best, n - i)
            break
    return best
