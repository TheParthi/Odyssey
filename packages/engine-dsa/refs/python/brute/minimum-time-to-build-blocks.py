from typing import List


def solve(blocks: List[int], split: int) -> int:
    n = len(blocks)
    full = (1 << n) - 1
    inf = float('inf')
    best = [inf] * (1 << n)
    for i in range(n):
        best[1 << i] = blocks[i]
    for mask in range(1, full + 1):
        part = (mask - 1) & mask
        while part > 0:
            t = split + max(best[part], best[mask ^ part])
            if t < best[mask]:
                best[mask] = t
            part = (part - 1) & mask
    return best[full]
