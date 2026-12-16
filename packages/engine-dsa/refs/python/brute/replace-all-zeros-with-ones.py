from typing import Any, List, Optional


def solve(n: int) -> int:
    digits = list(str(n))
    for i in range(len(digits)):
        if digits[i] == '0':
            digits[i] = '1'
    return int(''.join(digits))
