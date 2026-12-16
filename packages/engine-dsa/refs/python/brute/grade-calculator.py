def solve(marks: int) -> str:
    bands = [(90, 100, 'A'), (75, 89, 'B'), (60, 74, 'C'), (40, 59, 'D')]
    for band in bands:
        if band[0] <= marks <= band[1]:
            return band[2]
    return 'F'
