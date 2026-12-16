from typing import Any, List, Optional
from collections import deque
import heapq

def solve(A: int, B: int) -> List[int]:
    memory = [A, B]
    pA, pB = 0, 1

    def swap_values(x, y):
        memory[x], memory[y] = memory[y], memory[x]

    swap_values(pA, pB)
    return [memory[pA], memory[pB]]
