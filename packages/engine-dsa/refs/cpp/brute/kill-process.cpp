static bool inList(const vector<int>& v, int x) {
    for (int y : v) if (y == x) return true;
    return false;
}

vector<int> solve(vector<int>& pid, vector<int>& ppid, int kill) {
    vector<int> dead = {kill};
    bool grew = true;
    while (grew) {
        grew = false;
        for (size_t i = 0; i < pid.size(); i++) {
            if (inList(dead, ppid[i]) && !inList(dead, pid[i])) {
                dead.push_back(pid[i]);
                grew = true;
            }
        }
    }
    return dead;
}
