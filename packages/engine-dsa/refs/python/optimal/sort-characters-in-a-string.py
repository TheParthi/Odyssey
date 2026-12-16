from typing import Any, List, Optional

def solve(s: str) -> str:
    count = [0] * 58
    for ch in s:
        c = ord(ch) - 65
        if 0 <= c < 26 or 32 <= c < 58:
            count[c] += 1
    return "".join(chr(c + 65) * count[c] for c in range(58))
