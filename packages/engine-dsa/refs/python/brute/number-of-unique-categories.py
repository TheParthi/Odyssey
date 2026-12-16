from typing import List


def solve(categories: List[int]) -> int:
    n = len(categories)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for i in range(n):
        for j in range(i + 1, n):
            if categories[i] == categories[j]:
                parent[find(j)] = find(i)
    return sum(1 for i in range(n) if parent[i] == i)
