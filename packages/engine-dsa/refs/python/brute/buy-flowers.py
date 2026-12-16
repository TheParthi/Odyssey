from typing import List


def solve(cost: List[int], discount: List[List[int]], k: int) -> int:
    b = sorted(cost)[:k]
    full = 1 << k
    save = [0] * full
    for mask in range(1, full):
        low = (mask & -mask).bit_length() - 1
        save[mask] = save[mask ^ (1 << low)]
        sub = mask
        while sub > 0:
            if (sub >> low) & 1:
                idx = [t for t in range(k) if (sub >> t) & 1]
                for x, y in discount:
                    if x == len(idx):
                        save[mask] = max(save[mask], save[mask ^ sub] + b[idx[y - 1]])
            sub = (sub - 1) & mask
    return sum(b) - save[full - 1]
