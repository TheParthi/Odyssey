from collections import deque
from typing import List


def solve(low: int, high: int) -> List[int]:
    result = []
    if low == 0:
        result.append(0)
    queue = deque(range(1, 10))
    while queue:
        x = queue.popleft()
        if low <= x <= high:
            result.append(x)
        d = x % 10
        if d > 0 and x * 10 + d - 1 <= high:
            queue.append(x * 10 + d - 1)
        if d < 9 and x * 10 + d + 1 <= high:
            queue.append(x * 10 + d + 1)
    return result
