from typing import List


def solve(rooms: List[List[int]]) -> List[List[int]]:
    rows, cols = len(rooms), len(rooms[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for gr in range(rows):
        for gc in range(cols):
            if rooms[gr][gc] != 0:
                continue
            seen = [[False] * cols for _ in range(rows)]
            seen[gr][gc] = True
            queue = [(gr, gc, 0)]
            head = 0
            while head < len(queue):
                r, c, d = queue[head]
                head += 1
                if d < rooms[r][c]:
                    rooms[r][c] = d
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if nr < 0 or nr >= rows or nc < 0 or nc >= cols:
                        continue
                    if rooms[nr][nc] <= 0 or seen[nr][nc]:
                        continue
                    seen[nr][nc] = True
                    queue.append((nr, nc, d + 1))
    return rooms
