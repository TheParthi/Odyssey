from typing import Any, List, Optional


def solve(words: List[str]) -> int:
    best = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            if words[i] != words[j]:
                best = max(best, j - i + 1)
    return best
