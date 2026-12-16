from typing import Any, List, Optional

def solve(s: str) -> int:
    MAX, MIN = 2147483647, -2147483648
    i = 0
    while i < len(s) and s[i] == ' ':
        i += 1
    sign = 1
    if i < len(s) and s[i] in '+-':
        if s[i] == '-':
            sign = -1
        i += 1
    n = 0
    while i < len(s) and '0' <= s[i] <= '9':
        n = n * 10 + (ord(s[i]) - 48)
        if sign * n > MAX:
            return MAX
        if sign * n < MIN:
            return MIN
        i += 1
    return sign * n
