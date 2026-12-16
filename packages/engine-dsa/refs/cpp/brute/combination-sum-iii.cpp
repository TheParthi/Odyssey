static string joinDigits(const vector<int>& p) {
    string s;
    for (size_t i = 0; i < p.size(); i++) {
        if (i) s += ',';
        s += to_string(p[i]);
    }
    return s;
}

vector<vector<int>> solve(int k, int n) {
    vector<vector<int>> out;
    for (int mask = 0; mask < 512; mask++) {
        vector<int> pick;
        int sum = 0;
        for (int d = 1; d <= 9; d++)
            if (mask & (1 << (d - 1))) {
                pick.push_back(d);
                sum += d;
            }
        if ((int)pick.size() != k) continue;
        if (sum == n) out.push_back(pick);
    }
    sort(out.begin(), out.end(), [](const vector<int>& x, const vector<int>& y) { return joinDigits(x) < joinDigits(y); });
    return out;
}
