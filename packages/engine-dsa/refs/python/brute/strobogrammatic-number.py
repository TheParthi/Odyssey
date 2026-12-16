def solve(num: str) -> bool:
    turn = {"0": "0", "1": "1", "6": "9", "8": "8", "9": "6"}
    rotated = ""
    for d in reversed(num):
        if d not in turn:
            return False
        rotated += turn[d]
    return rotated == num
