def solve(a: int, b: int) -> str:
    answer = ''
    if a > b:
        answer = 'First'
    if a < b:
        answer = 'Second'
    if a == b:
        answer = 'Equal'
    return answer
