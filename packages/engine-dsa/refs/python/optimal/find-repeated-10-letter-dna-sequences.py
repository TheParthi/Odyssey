from typing import Any, List, Optional
from collections import deque
import heapq

def solve(s: str) -> List[str]:
    seen = set()
    repeated = {}
    for i in range(len(s) - 9):
        piece = s[i:i + 10]
        if piece in seen:
            repeated[piece] = True
        else:
            seen.add(piece)
    return list(repeated)
