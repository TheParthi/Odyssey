from typing import List


def solve(size: int, stream: List[int]) -> List[float]:
    buf = [0] * size
    pos = count = total = 0
    out = []
    for v in stream:
        total += v - buf[pos]
        buf[pos] = v
        pos = (pos + 1) % size
        count = min(count + 1, size)
        out.append(total / count)
    return out
