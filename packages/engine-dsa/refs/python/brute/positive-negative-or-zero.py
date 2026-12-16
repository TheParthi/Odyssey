def solve(N: int) -> str:
    text = str(N)
    if text[0] == '-':
        return 'Negative'
    all_zero = True
    for ch in text:
        if ch != '0':
            all_zero = False
    if all_zero:
        return 'Zero'
    return 'Positive'
