def solve(eggs: int, floors: int) -> int:
    cover = [0] * (eggs + 1)
    moves = 0
    while cover[eggs] < floors:
        moves += 1
        for e in range(eggs, 0, -1):
            cover[e] = cover[e] + cover[e - 1] + 1
    return moves
