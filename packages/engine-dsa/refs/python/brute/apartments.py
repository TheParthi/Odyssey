from typing import List


def solve(applicants: List[int], apartments: List[int], k: int) -> int:
    want = sorted(applicants)
    taken = [False] * len(apartments)
    matched = 0
    for size in want:
        pick = -1
        for j in range(len(apartments)):
            if not taken[j] and abs(apartments[j] - size) <= k and (pick == -1 or apartments[j] < apartments[pick]):
                pick = j
        if pick != -1:
            taken[pick] = True
            matched += 1
    return matched
