from typing import List


def solve(f: List[List[int]], g: List[List[int]]) -> List[bool]:
    df = -1
    for c, e in f:
        if c > 0 and e > df:
            df = e
    dg = -1
    for c, e in g:
        if c > 0 and e > dg:
            dg = e
    return [df <= dg, df >= dg, df == dg]
