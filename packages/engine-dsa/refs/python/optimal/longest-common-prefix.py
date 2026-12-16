from typing import List


def solve(words: List[str]) -> str:
    first = words[0]
    for k in range(len(first)):
        for w in words:
            if k >= len(w) or w[k] != first[k]:
                return first[:k]
    return first
