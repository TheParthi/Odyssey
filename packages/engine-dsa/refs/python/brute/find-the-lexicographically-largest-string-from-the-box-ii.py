from typing import Any, List, Optional


def solve(word: str, numFriends: int) -> str:
    n = len(word)
    best = ''

    def cut(start, left):
        nonlocal best
        if left == 1:
            last = word[start:]
            if last > best:
                best = last
            return
        for end in range(start + 1, n - left + 2):
            piece = word[start:end]
            if piece > best:
                best = piece
            cut(end, left - 1)

    cut(0, numFriends)
    return best
