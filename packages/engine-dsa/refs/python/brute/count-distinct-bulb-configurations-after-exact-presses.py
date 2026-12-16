def solve(n: int, presses: int) -> int:
    width = min(n, 6)
    masks = [0, 0, 0, 0]
    for label in range(1, width + 1):
        bit = 1 << (label - 1)
        masks[0] |= bit
        if label % 2 == 0:
            masks[1] |= bit
        if label % 2 == 1:
            masks[2] |= bit
        if label % 3 == 1:
            masks[3] |= bit
    states = {masks[0]}
    for _ in range(presses):
        nxt = set()
        for s in states:
            for m in masks:
                nxt.add(s ^ m)
        states = nxt
    return len(states)
