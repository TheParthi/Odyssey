def solve(N: int) -> str:
    text = ''
    for i in range(1, N + 1):
        if i > 1:
            text += ' '
        text += str(i)
    return text
