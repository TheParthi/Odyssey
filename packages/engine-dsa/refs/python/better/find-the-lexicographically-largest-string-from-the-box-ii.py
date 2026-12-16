from typing import Any, List, Optional


def solve(word: str, numFriends: int) -> str:
    if numFriends == 1:
        return word
    length = len(word) - numFriends + 1
    best = ''
    for i in range(len(word)):
        cand = word[i:i + length]
        if cand > best:
            best = cand
    return best
