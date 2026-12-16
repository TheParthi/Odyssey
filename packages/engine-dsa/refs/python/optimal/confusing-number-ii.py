def solve(n: int) -> int:
    turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6]
    count = 0
    stack = [(d, turn[d], 10) for d in (1, 6, 8, 9) if d <= n]
    while stack:
        num, rot, place = stack.pop()
        if num != rot:
            count += 1
        for d in (0, 1, 6, 8, 9):
            nxt = num * 10 + d
            if nxt > n:
                break
            stack.append((nxt, turn[d] * place + rot, place * 10))
    return count
