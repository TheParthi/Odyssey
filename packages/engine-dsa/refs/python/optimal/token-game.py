from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, k: int, moves: List[int]) -> str:
    win = [False] * (k + 1)
    for t in range(1, k + 1):
        for i in range(n):
            if moves[i] > t:
                break
            if not win[t - moves[i]]:
                win[t] = True
                break
    return 'First' if win[k] else 'Second'
