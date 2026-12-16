from typing import Any, List, Optional

def solve(values: List[int]) -> str:
    arr = list(values)
    even = 0
    odd = 0
    for j in range(0, len(arr) - 1, 2):
        if arr[j] > arr[j + 1]:
            even += 1
        else:
            odd += 1
    if even > odd:
        return "Even"
    if odd > even:
        return "Odd"
    return "Tie"
