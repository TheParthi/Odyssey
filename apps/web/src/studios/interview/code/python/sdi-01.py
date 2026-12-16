# Turns a number into letters, then finds the long address again.
def solve(input):
    letters = input["letters"]
    next_number = input["first"]
    answers = []
    address_of = {}  # code -> long address
    code_of = {}  # long address -> code

    for request in input["requests"]:
        action = request["action"]
        value = request["value"]
        if action == "open":
            answers.append(address_of.get(value, "not found"))
        elif value in code_of:
            answers.append(code_of[value])
        else:
            left = next_number
            code = letters[left % 62]
            left = left // 62
            while left > 0:
                code = letters[left % 62] + code
                left = left // 62
            next_number += 1
            address_of[code] = value
            code_of[value] = code
            answers.append(code)
    return answers
