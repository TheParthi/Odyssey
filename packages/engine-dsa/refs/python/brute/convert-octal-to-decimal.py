from typing import Any, List, Optional

def solve(N: str) -> int:
    value = 0
    L = len(N)
    for i in range(L):
        digit = int(N[i])
        place = 1
        for _ in range(L - 1 - i):
            place *= 8
        value += digit * place
    return value
