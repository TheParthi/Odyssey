from typing import List


def solve(arr: List[str]) -> int:
    best = 0
    for mask in range(1 << len(arr)):
        s = ""
        for i in range(len(arr)):
            if (mask >> i) & 1:
                s += arr[i]
        if len(set(s)) == len(s) and len(s) > best:
            best = len(s)
    return best
