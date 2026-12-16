from collections import Counter
from typing import Any, List, Optional

def solve(tasks: List[str], n: int) -> int:
    count = Counter(tasks)
    most = max(count.values())
    tied = sum(1 for c in count.values() if c == most)
    frame = (most - 1) * (n + 1) + tied
    return max(len(tasks), frame)
