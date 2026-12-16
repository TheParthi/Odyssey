string solve(string& s, vector<vector<int>>& shift) {
    string t = s;
    for (size_t k = 0; k < shift.size(); k++) {
        int dir = shift[k][0], amount = shift[k][1];
        for (int r = 0; r < amount; r++) {
            if (dir == 0) t = t.substr(1) + t[0];
            else t = string(1, t[t.size() - 1]) + t.substr(0, t.size() - 1);
        }
    }
    return t;
}
