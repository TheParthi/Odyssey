from typing import Any, List, Optional


def solve(keyboard: str, word: str) -> int:
    at = 0
    total = 0
    for c in word:
        pos = 0
        while keyboard[pos] != c:
            pos += 1
        total += abs(pos - at)
        at = pos
    return total
