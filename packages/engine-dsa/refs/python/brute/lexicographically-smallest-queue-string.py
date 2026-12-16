def solve(s: str, k: int) -> str:
    seen = {s}
    queue = [s]
    best = s
    i = 0
    while i < len(queue):
        cur = queue[i]
        i += 1
        if cur < best:
            best = cur
        for j in range(k):
            nxt = cur[:j] + cur[j + 1:] + cur[j]
            if nxt in seen:
                continue
            seen.add(nxt)
            queue.append(nxt)
    return best
