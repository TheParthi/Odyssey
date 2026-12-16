vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string digit = to_string(r + 1), run;
        for (int i = 0; i <= r; i++) run += digit;
        rows.push_back(run);
    }
    return rows;
}
