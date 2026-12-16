from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    temp = []
    for i in range(len(arr) - 1, -1, -1):
        temp.append(arr[i])
    for i in range(len(arr)):
        arr[i] = temp[i]
    return arr
