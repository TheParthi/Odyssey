from typing import Any, List, Optional

def solve(k: int, digit1: int, digit2: int) -> int:
    ds = [digit1] if digit1 == digit2 else [min(digit1, digit2), max(digit1, digit2)]
    queue = [d for d in ds if d > 0]
    head = 0
    while head < len(queue):
        x = queue[head]
        head += 1
        if x > k and x % k == 0:
            return x
        for d in ds:
            y = x * 10 + d
            if y <= 99999:
                queue.append(y)
    return -1
