from typing import Any, List, Optional


def solve(arr1: List[int], arr2: List[int], arr3: List[int]) -> List[int]:
    out = []
    for x in arr1:
        in2 = False
        for y in arr2:
            if y == x:
                in2 = True
        in3 = False
        for z in arr3:
            if z == x:
                in3 = True
        if in2 and in3:
            out.append(x)
    return out
