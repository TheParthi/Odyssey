from typing import List


def solve(nums: List[int]) -> List[int]:
    a = sorted(nums)
    n = len(a)
    if n == 0:
        return []
    size = [1] * n
    parent = list(range(n))
    end = 0
    for i in range(n):
        for j in range(i):
            if a[i] % a[j] == 0 and size[j] + 1 > size[i]:
                size[i] = size[j] + 1
                parent[i] = j
        if size[i] > size[end]:
            end = i
    out = [a[end]]
    while parent[end] != end:
        end = parent[end]
        out.append(a[end])
    out.reverse()
    return out
