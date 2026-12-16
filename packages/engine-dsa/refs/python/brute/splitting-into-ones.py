def solve(n: int) -> int:
    cost = [0] * (n + 1)
    for x in range(2, n + 1):
        cost[x] = -1
        for a in range(1, x):
            here = a * (x - a) + cost[a] + cost[x - a]
            if cost[x] < 0 or here < cost[x]:
                cost[x] = here
    return cost[n]
