from typing import Any, List, Optional

def solve(arr: List[int], start: int, end: int, mod: int) -> int:
    steps = [-1] * mod
    steps[start] = 0
    queue = [start]
    head = 0
    while head < len(queue):
        v = queue[head]
        head += 1
        if v == end:
            return steps[v]
        for a in arr:
            w = (v * a) % mod
            if steps[w] != -1:
                continue
            steps[w] = steps[v] + 1
            queue.append(w)
    return -1
