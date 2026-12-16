from typing import List


def solve(arr1: List[int], arr2: List[int], arr3: List[int]) -> List[int]:
    out = []
    i = j = k = 0
    while i < len(arr1) and j < len(arr2) and k < len(arr3):
        a, b, c = arr1[i], arr2[j], arr3[k]
        if a == b == c:
            out.append(a)
            i += 1
            j += 1
            k += 1
        else:
            low = min(a, b, c)
            if a == low:
                i += 1
            if b == low:
                j += 1
            if c == low:
                k += 1
    return out
