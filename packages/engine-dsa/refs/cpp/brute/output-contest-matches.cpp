string solve(int n) {
    deque<string> teams;
    for (int t = 1; t <= n; t++) teams.push_back(to_string(t));
    while (teams.size() > 1) {
        deque<string> next;
        while (!teams.empty()) {
            string strong = teams.front(); teams.pop_front();
            string weak = teams.back(); teams.pop_back();
            next.push_back("(" + strong + "," + weak + ")");
        }
        teams = next;
    }
    return teams.front();
}
