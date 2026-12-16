from typing import List


def solve(encoded1: List[List[int]], encoded2: List[List[int]]) -> List[List[int]]:
    a = [v for v, f in encoded1 for _ in range(f)]
    b = [v for v, f in encoded2 for _ in range(f)]
    ans: List[List[int]] = []
    for pos in range(len(a)):
        p = a[pos] * b[pos]
        if ans and ans[-1][0] == p:
            ans[-1][1] += 1
        else:
            ans.append([p, 1])
    return ans
