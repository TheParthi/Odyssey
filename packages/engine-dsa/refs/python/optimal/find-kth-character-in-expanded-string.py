from typing import Any, List, Optional
def solve(s: str, k: int) -> str:
    words = s.split(' ')
    rest = k
    for word in words:
        length = len(word)
        size = length * (length + 1) // 2
        if rest < size:
            j = 0
            while (j + 1) * (j + 2) // 2 <= rest:
                j += 1
            return word[j]
        rest -= size
        if rest == 0:
            return ' '
        rest -= 1
    return ''
