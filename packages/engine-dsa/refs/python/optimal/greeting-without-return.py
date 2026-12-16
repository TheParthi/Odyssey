from typing import Any, List, Optional
from collections import deque
import heapq

def solve(text: str) -> str:
    screen = []

    def greet():
        screen.append(text + '\n')

    greet()
    return ''.join(screen)
