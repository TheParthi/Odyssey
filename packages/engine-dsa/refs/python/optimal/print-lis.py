from typing import List


def solve(arr: List[int]) -> List[int]:
    n = len(arr)
    if n == 0:
        return []
    length = [1] * n
    parent = list(range(n))
    for i in range(n):
        for j in range(i):
            if arr[j] < arr[i] and length[j] + 1 > length[i]:
                length[i] = length[j] + 1
                parent[i] = j
    end = 0
    for i in range(1, n):
        if length[i] > length[end]:
            end = i
    out = [arr[end]]
    while parent[end] != end:
        end = parent[end]
        out.append(arr[end])
    out.reverse()
    return out
