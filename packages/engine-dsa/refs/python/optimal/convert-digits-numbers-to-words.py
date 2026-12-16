def solve(num: int) -> str:
    small = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
             'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
    tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
    if num == 0:
        return 'zero'
    words = []
    thousands = num // 1000
    hundreds = (num // 100) % 10
    last_two = num % 100
    if thousands > 0:
        words += [small[thousands], 'thousand']
    if hundreds > 0:
        words += [small[hundreds], 'hundred']
    if last_two >= 20:
        words.append(tens[last_two // 10])
        if last_two % 10 > 0:
            words.append(small[last_two % 10])
    elif last_two > 0:
        words.append(small[last_two])
    return ' '.join(words)
