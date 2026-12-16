from collections import deque


def solve(k: int, digit1: int, digit2: int) -> int:
    ds = [digit1] if digit1 == digit2 else [min(digit1, digit2), max(digit1, digit2)]
    queue = deque(d for d in ds if d > 0)
    seen = set()
    while queue:
        x = queue.popleft()
        if x > k and x % k == 0:
            return x
        for d in ds:
            y = x * 10 + d
            if y > 99999:
                break
            if y > k and y % k in seen:
                continue
            if y > k:
                seen.add(y % k)
            queue.append(y)
    return -1
