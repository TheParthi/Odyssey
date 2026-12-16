from typing import Any, List, Optional
from collections import deque
import heapq

class Box:
    def __init__(self, value):
        self.value = value


def solve(A: int, B: int) -> List[int]:
    a, b = Box(A), Box(B)

    def swap_values(first, second):
        first.value, second.value = second.value, first.value

    swap_values(a, b)
    return [a.value, b.value]
