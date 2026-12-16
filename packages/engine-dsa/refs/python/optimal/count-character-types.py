from typing import Any, List, Optional

def solve(s: str) -> List[int]:
    v = c = d = sp = 0
    for ch in s:
        code = ord(ch)
        low = code | 32
        letter = 97 <= low <= 122
        if code == 32:
            sp += 1
        elif 48 <= code <= 57:
            d += 1
        elif letter and chr(low) in 'aeiou':
            v += 1
        elif letter:
            c += 1
    return [v, c, d, sp]
