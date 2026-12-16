from typing import Any, List, Optional

def solve(dist: List[int], hour: float) -> int:
    n = len(dist)
    budget = round(hour * 100)
    if budget <= (n - 1) * 100:
        return -1
    speed = 0
    late = True
    while late:
        speed += 1
        whole = 0
        for i in range(n - 1):
            whole += -(-dist[i] // speed)
        late = (whole * speed + dist[n - 1]) * 100 > budget * speed
    return speed
