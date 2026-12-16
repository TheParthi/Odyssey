def solve(s: str) -> int:
    goal = ''.join(sorted(s))
    dist = {s: 0}
    queue = [s]
    head = 0
    while head < len(queue):
        cur = queue[head]
        head += 1
        if cur == goal:
            return dist[cur]
        n = len(cur)
        for i in range(n):
            for j in range(i + 2, n + 1):
                if i == 0 and j == n:
                    continue
                nxt = cur[:i] + ''.join(sorted(cur[i:j])) + cur[j:]
                if nxt not in dist:
                    dist[nxt] = dist[cur] + 1
                    queue.append(nxt)
    return -1
