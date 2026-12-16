from typing import List


def solve(n: int, m: int, edges: List[List[int]]) -> bool:
    for code in range(m ** n):
        color = [(code // m ** v) % m for v in range(n)]
        if all(color[u] != color[v] for u, v in edges):
            return True
    return False
