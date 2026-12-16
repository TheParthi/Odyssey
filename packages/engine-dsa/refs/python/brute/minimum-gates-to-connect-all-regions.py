from collections import deque


def solve(path: str) -> int:
    fence = set()
    seen = set()
    x = y = 0
    min_x = max_x = min_y = max_y = 0
    for c in path:
        nx = x + 1 if c == 'E' else x - 1 if c == 'W' else x
        ny = y + 1 if c == 'N' else y - 1 if c == 'S' else y
        fence.add(('v', x, min(y, ny)) if nx == x else ('h', min(x, nx), y))
        x, y = nx, ny
        min_x, max_x = min(min_x, x), max(max_x, x)
        min_y, max_y = min(min_y, y), max(max_y, y)
    regions = 0
    for cx in range(min_x - 1, max_x + 1):
        for cy in range(min_y - 1, max_y + 1):
            if (cx, cy) in seen:
                continue
            regions += 1
            seen.add((cx, cy))
            queue = deque([(cx, cy)])
            while queue:
                qx, qy = queue.popleft()
                steps = [
                    (1, 0, ('v', qx + 1, qy)),
                    (-1, 0, ('v', qx, qy)),
                    (0, 1, ('h', qx, qy + 1)),
                    (0, -1, ('h', qx, qy)),
                ]
                for mx, my, wall in steps:
                    ax, ay = qx + mx, qy + my
                    if ax < min_x - 1 or ax > max_x or ay < min_y - 1 or ay > max_y:
                        continue
                    if wall in fence or (ax, ay) in seen:
                        continue
                    seen.add((ax, ay))
                    queue.append((ax, ay))
    return regions - 1
