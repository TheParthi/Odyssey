from typing import Any, List, Optional


def solve(x: int, n: int) -> str:
    line = ''
    for k in range(n):
        if k > 0:
            line += ' '
        line += str(x)
    return line
