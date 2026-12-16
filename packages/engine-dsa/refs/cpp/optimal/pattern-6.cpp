vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string s;
        for (int i = 1; i <= n - r; i++) s += to_string(i);
        rows.push_back(s);
    }
    return rows;
}
