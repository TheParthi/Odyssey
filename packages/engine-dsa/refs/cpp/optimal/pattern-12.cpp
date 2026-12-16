vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string up;
        for (int i = 1; i <= r + 1; i++) up += to_string(i);
        string down(up.rbegin(), up.rend());
        rows.push_back(up + string(2 * (n - r - 1), ' ') + down);
    }
    return rows;
}
