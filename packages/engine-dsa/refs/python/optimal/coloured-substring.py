from typing import Any, List, Optional
from collections import deque
import heapq

def solve(k: int, s: str) -> int:
    pattern = 'RGB'
    best = k
    for shift in range(3):
        wrong = 0
        for i in range(len(s)):
            if s[i] != pattern[(i + shift) % 3]:
                wrong += 1
            if i >= k and s[i - k] != pattern[(i - k + shift) % 3]:
                wrong -= 1
            if i >= k - 1:
                best = min(best, wrong)
    return best
