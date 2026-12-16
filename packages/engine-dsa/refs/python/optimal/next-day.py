def solve(date: str) -> str:
    y = int(date[0:4])
    m = int(date[5:7])
    d = int(date[8:10])
    leap = (y % 4 == 0 and y % 100 != 0) or y % 400 == 0
    days = [31, 29 if leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    day_of_year = d + sum(days[: m - 1])
    target = day_of_year + 1
    if target > (366 if leap else 365):
        y += 1
        target = 1
    month = 1
    while target > days[month - 1]:
        target -= days[month - 1]
        month += 1
    return "%d-%02d-%02d" % (y, month, target)
