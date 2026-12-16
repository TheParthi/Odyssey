from typing import Any, List, Optional


def solve(a: str, b: str) -> int:
    rep = ''
    count = 0
    while len(rep) < len(b) + 2 * len(a):
        rep += a
        count += 1
        for p in range(len(rep) - len(b) + 1):
            k = 0
            while k < len(b) and rep[p + k] == b[k]:
                k += 1
            if k == len(b):
                return count
    return -1
