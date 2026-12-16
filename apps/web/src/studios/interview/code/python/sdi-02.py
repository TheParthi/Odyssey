# Every failed try costs one wait, and the waits grow.
def solve(input):
    longest_wait = input["longestWait"]
    answers = []

    for request in input["requests"]:
        fails = request["fails"]
        if fails >= input["tries"]:
            answers.append(-1)
            continue
        time = request["second"]
        wait = input["firstWait"]
        for _ in range(fails):
            time += wait
            wait = min(wait * 2, longest_wait)
        answers.append(time)
    return answers
