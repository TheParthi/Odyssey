def solve(n: int) -> bool:
    text = str(n)
    source = '01689'
    target = '01986'
    rotated = ''
    for i in range(len(text) - 1, -1, -1):
        j = source.find(text[i])
        if j == -1:
            return False
        rotated = rotated + target[j]
    return int(rotated) != n
