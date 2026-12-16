vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        bool edge = r == 0 || r == n - 1;
        string middle(max(0, n - 2), edge ? '*' : ' ');
        rows.push_back(n == 1 ? "*" : "*" + middle + "*");
    }
    return rows;
}
