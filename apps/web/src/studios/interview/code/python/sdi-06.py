# Works out the new tokens only when a customer asks.
def solve(input):
    most = input["most"]
    every = input["every"]
    answers = []
    tokens = {}  # customer -> tokens left
    looked = {}  # customer -> the second we last looked

    for request in input["requests"]:
        who = request["who"]
        second = request["second"]
        left = most
        if who in tokens:
            given = second // every - looked[who] // every
            left = min(most, tokens[who] + given)
        allowed = left > 0
        if allowed:
            left -= 1
        tokens[who] = left
        looked[who] = second
        answers.append(allowed)
    return answers
