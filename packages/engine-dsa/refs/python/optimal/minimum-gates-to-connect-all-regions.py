def solve(path: str) -> int:
    points = {(0, 0)}
    edges = set()
    x = y = 0
    for c in path:
        nx = x + 1 if c == 'E' else x - 1 if c == 'W' else x
        ny = y + 1 if c == 'N' else y - 1 if c == 'S' else y
        edges.add(('v', x, min(y, ny)) if nx == x else ('h', min(x, nx), y))
        points.add((nx, ny))
        x, y = nx, ny
    return len(edges) - len(points) + 1
