from typing import Any, List, Optional

def solve(s: str) -> int:
    total = num = 0
    for ch in s:
        if '0' <= ch <= '9':
            num = num * 10 + (ord(ch) - 48)
        else:
            total += num
            num = 0
    return total + num
