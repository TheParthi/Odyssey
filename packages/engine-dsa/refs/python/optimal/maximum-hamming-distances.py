from typing import List


def solve(nums: List[int], m: int) -> List[int]:
    full = (1 << m) - 1
    dist = [-1] * (1 << m)
    queue = []
    for x in nums:
        if dist[x] == -1:
            dist[x] = 0
            queue.append(x)
    h = 0
    while h < len(queue):
        x = queue[h]
        h += 1
        for b in range(m):
            y = x ^ (1 << b)
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                queue.append(y)
    return [m - dist[x ^ full] for x in nums]
