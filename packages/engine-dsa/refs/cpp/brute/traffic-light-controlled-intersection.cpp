vector<string> solve(vector<int>& cars, vector<int>& directions) {
    vector<string> log;
    for (size_t i = 0; i < cars.size(); i++) {
        int roadId = directions[i] <= 2 ? 1 : 2;
        int green = 1;
        for (size_t p = 0; p < i; p++) green = directions[p] <= 2 ? 1 : 2;
        string name = roadId == 1 ? "A" : "B";
        if (green != roadId) log.push_back("Road " + name + " turns green");
        log.push_back("Car " + to_string(cars[i]) + " crosses road " + name + " in direction " + to_string(directions[i]));
    }
    return log;
}
