# Puts a new post on the home page of every follower at once.
def solve(input):
    show = input["show"]
    answers = []
    fans_of = {}  # person -> the people who follow them
    home = {}  # person -> the lines on their home page
    for pair in input["follows"]:
        fans_of.setdefault(pair["star"], []).append(pair["fan"])

    for request in input["requests"]:
        who = request["who"]
        if request["action"] == "post":
            line = who + ": " + request["words"]
            fans = fans_of.get(who, [])
            for fan in fans:
                home[fan] = ([line] + home.get(fan, []))[:show]
            answers.append(fans)
        else:
            answers.append(home.get(who, []))
    return answers
