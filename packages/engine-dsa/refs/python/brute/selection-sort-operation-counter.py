from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    a = arr[:]
    comparisons = 0
    swaps = 0
    for i in range(len(a) - 1):
        min_index = i
        for j in range(i + 1, len(a)):
            comparisons += 1
            if a[j] < a[min_index]:
                min_index = j
        if min_index != i:
            a[i], a[min_index] = a[min_index], a[i]
            swaps += 1
    return [comparisons, swaps]
