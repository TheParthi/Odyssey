# Keeps each text with the minute it runs out.
def solve(input):
    answers = []
    texts = {}  # code -> text
    ends = {}  # code -> the minute it runs out, or -1 for never

    for request in input["requests"]:
        minute = request["minute"]
        value = request["value"]
        keep = request["keep"]
        if request["action"] == "save":
            code = "p" + str(len(texts) + 1)
            texts[code] = value
            ends[code] = -1 if keep == 0 else minute + keep
            answers.append(code)
        elif value in texts and (ends[value] == -1 or minute < ends[value]):
            answers.append(texts[value])
        else:
            answers.append("gone")
    return answers
