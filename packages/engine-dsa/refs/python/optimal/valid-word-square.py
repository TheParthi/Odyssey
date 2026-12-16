from typing import List


def solve(words: List[str]) -> bool:
    n = len(words)
    for r, w in enumerate(words):
        for c in range(len(w)):
            if c >= n or r >= len(words[c]):
                return False
            if w[c] != words[c][r]:
                return False
    return True
