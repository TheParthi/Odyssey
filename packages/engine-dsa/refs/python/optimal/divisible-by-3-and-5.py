def solve(N: int) -> str:
    if N % 15 == 0:
        return 'Both'
    if N % 3 == 0:
        return 'Three'
    if N % 5 == 0:
        return 'Five'
    return 'None' 
