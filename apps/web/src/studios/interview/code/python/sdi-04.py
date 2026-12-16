# Counts the plays, then puts the songs in order.
def solve(input):
    top = input["top"]
    answers = []
    plays = {}  # song -> number of plays

    for request in input["requests"]:
        song = request["song"]
        plays[song] = plays.get(song, 0) + 1
        songs = sorted(plays, key=lambda name: (-plays[name], name))
        answers.append(songs[:top])
    return answers
