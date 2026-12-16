def solve(year: int, month: int) -> int:
    lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    leap = (year % 4 == 0 and year % 100 != 0) or year % 400 == 0
    if month == 2 and leap:
        return 29
    return lengths[month - 1]
