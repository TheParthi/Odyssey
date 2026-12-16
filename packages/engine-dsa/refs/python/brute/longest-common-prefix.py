from typing import List


def solve(words: List[str]) -> str:
    s = sorted(words)
    first, last = s[0], s[-1]
    k = 0
    while k < len(first) and k < len(last) and first[k] == last[k]:
        k += 1
    return first[:k]
