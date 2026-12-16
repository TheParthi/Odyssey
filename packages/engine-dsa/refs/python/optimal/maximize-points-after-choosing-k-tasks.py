from typing import List


def solve(technique1: List[int], technique2: List[int], k: int) -> int:
    total = sum(technique2)
    gain = sorted((a - b for a, b in zip(technique1, technique2)), reverse=True)
    for r, g in enumerate(gain):
        if r < k or g > 0:
            total += g
    return total
