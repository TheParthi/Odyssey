from typing import Any, List, Optional

def solve(n: int) -> int:
    turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6]
    count = 0
    for x in range(1, n + 1):
        rest, rotated = x, 0
        while rest > 0:
            d = rest % 10
            if turn[d] < 0:
                break
            rotated = rotated * 10 + turn[d]
            rest //= 10
        if rest == 0 and rotated != x:
            count += 1
    return count
