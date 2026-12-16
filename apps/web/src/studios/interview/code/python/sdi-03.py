# Moves a person's place past the letters they had not seen yet.
def solve(input):
    text = input["start"]
    answers = []
    changes = []  # where each change really went in, and its length

    for request in input["requests"]:
        spot = request["place"]
        add = request["add"]
        for where, length in changes[request["seen"]:]:
            if where <= spot:
                spot += length
        text = text[:spot] + add + text[spot:]
        changes.append((spot, len(add)))
        answers.append(text)
    return answers
