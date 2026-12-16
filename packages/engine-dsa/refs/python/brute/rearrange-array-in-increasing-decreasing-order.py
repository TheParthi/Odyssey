from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    a = arr[:]
    h = len(a) / 2
    for i in range(len(a)):
        lim = h if i < h else len(a)
        j = i + 1
        while j < lim:
            if (i < h and a[j] < a[i]) or (i >= h and a[j] > a[i]):
                a[i], a[j] = a[j], a[i]
            j += 1
    return a
