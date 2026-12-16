def solve(x: int, y: int) -> int:
    tx, ty = abs(x), abs(y)
    top = max(tx, ty) + 2
    moves = ((1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2))
    if tx == 0 and ty == 0:
        return 0
    seen = {(0, 0)}
    queue = [(0, 0)]
    steps = 0
    while True:
        nxt = []
        for cx, cy in queue:
            for dx, dy in moves:
                nx, ny = cx + dx, cy + dy
                if nx < -1 or ny < -1 or nx > top or ny > top or (nx, ny) in seen:
                    continue
                if nx == tx and ny == ty:
                    return steps + 1
                seen.add((nx, ny))
                nxt.append((nx, ny))
        queue = nxt
        steps += 1
