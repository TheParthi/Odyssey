from typing import List


def solve(intervals: List[List[int]]) -> List[List[int]]:
    lst = [[p[0], p[1]] for p in intervals]
    merged = True
    while merged:
        merged = False
        for i in range(len(lst)):
            for j in range(i + 1, len(lst)):
                if lst[i][0] <= lst[j][1] and lst[j][0] <= lst[i][1]:
                    lst[i] = [min(lst[i][0], lst[j][0]), max(lst[i][1], lst[j][1])]
                    del lst[j]
                    merged = True
                    break
            if merged:
                break
    lst.sort(key=lambda x: x[0])
    return lst
