from typing import Any, List, Optional

def solve(num: int) -> str:
    u = num + 4294967296 if num < 0 else num
    digits = '0123456789abcdef'
    out = ''
    place = 268435456
    while place >= 1:
        d = 0
        while u >= place:
            u -= place
            d += 1
        if out != '' or d > 0 or place == 1:
            out += digits[d]
        place //= 16
    return out
