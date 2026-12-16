def solve(N: int) -> str:
    digits = str(abs(N))
    total = 0
    for ch in digits:
        total += int(ch)
    by_three = total % 3 == 0
    last = digits[-1]
    by_five = last == '0' or last == '5'
    if by_three and by_five:
        return 'Both'
    if by_three:
        return 'Three'
    if by_five:
        return 'Five'
    return 'None'
