from typing import List


def solve(pages: List[int], students: int) -> int:
    if students > len(pages):
        return -1
    cap = max(pages)
    while True:
        count, load = 1, 0
        for p in pages:
            if load + p > cap:
                count += 1
                load = p
            else:
                load += p
        if count <= students:
            return cap
        cap += 1
