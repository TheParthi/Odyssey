from typing import Any, List, Optional

def solve(N: int) -> str:
    x = abs(N)
    bits = ''
    while x > 0:
        bits = str(x % 2) + bits
        x //= 2
    return 'Odd' if bits.endswith('1') else 'Even'
