def solve(year: int, month: int) -> int:
    days = 31
    for m in range(2, month + 1):
        if m == 8:
            days = 31
        else:
            days = 30 if days == 31 else 31
    if month != 2:
        return days
    leap = False
    if year % 4 == 0:
        leap = True
    if year % 100 == 0:
        leap = False
    if year % 400 == 0:
        leap = True
    return 29 if leap else 28
