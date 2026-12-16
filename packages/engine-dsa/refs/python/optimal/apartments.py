from typing import List


def solve(applicants: List[int], apartments: List[int], k: int) -> int:
    a = sorted(applicants)
    b = sorted(apartments)
    i = j = matched = 0
    while i < len(a) and j < len(b):
        if b[j] < a[i] - k:
            j += 1
        elif b[j] > a[i] + k:
            i += 1
        else:
            matched += 1
            i += 1
            j += 1
    return matched
