from typing import List


def solve(matrix: List[List[int]], queries: List[int]) -> List[int]:
    n = len(matrix)
    d = [row[:] for row in matrix]
    added = []
    ans = [0] * n
    for s in range(n - 1, -1, -1):
        m = queries[s]
        added.append(m)
        dm = d[m]
        for i in range(n):
            di = d[i]
            dim = di[m]
            for j in range(n):
                if dim + dm[j] < di[j]:
                    di[j] = dim + dm[j]
        total = 0
        for i in added:
            di = d[i]
            for j in added:
                total += di[j]
        ans[s] = total
    return ans
