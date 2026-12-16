from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    buckets = [[], [], []]
    pos = 1
    for v in values:
        buckets[pos % 3].append(v)
        pos += 1
    return buckets[0] + buckets[1] + buckets[2]
