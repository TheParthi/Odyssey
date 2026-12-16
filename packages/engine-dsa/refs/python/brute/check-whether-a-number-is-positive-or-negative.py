def solve(n: int) -> str:
    text = str(n)
    if text == '0':
        return 'Zero'
    if text[0] == '-':
        return 'Negative'
    return 'Positive'
