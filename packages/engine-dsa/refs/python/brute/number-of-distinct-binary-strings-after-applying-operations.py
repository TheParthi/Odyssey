def solve(s: str, k: int) -> int:
    seen = {s}
    queue = [s]
    head = 0
    while head < len(queue):
        cur = queue[head]
        head += 1
        for i in range(len(cur) - k + 1):
            flipped = ''.join('1' if c == '0' else '0' for c in cur[i:i + k])
            nxt = cur[:i] + flipped + cur[i + k:]
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return len(seen) % 1000000007
