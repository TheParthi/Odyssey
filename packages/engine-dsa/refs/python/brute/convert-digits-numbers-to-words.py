from typing import List


def solve(num: int) -> str:
    ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
            "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
    tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
    if num == 0:
        return "zero"
    rest = num
    thousands = 0
    while rest >= 1000:
        rest -= 1000
        thousands += 1
    hundreds = 0
    while rest >= 100:
        rest -= 100
        hundreds += 1
    tens_digit = 0
    while rest >= 10:
        rest -= 10
        tens_digit += 1
    words: List[str] = []
    if thousands > 0:
        words += [ones[thousands], "thousand"]
    if hundreds > 0:
        words += [ones[hundreds], "hundred"]
    if tens_digit == 1:
        words.append(ones[10 + rest])
    elif tens_digit > 1:
        words.append(tens[tens_digit])
    if tens_digit != 1 and rest > 0:
        words.append(ones[rest])
    return " ".join(words)
