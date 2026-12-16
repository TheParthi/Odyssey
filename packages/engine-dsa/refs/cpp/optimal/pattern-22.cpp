vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n - 1; r++) {
        int d = min(r, 2 * n - 2 - r);
        string left, middle;
        for (int i = 0; i < d; i++) left += to_string(n - i);
        string digit = to_string(n - d);
        for (int i = 0; i < 2 * n - 1 - 2 * d; i++) middle += digit;
        string right(left.rbegin(), left.rend());
        rows.push_back(left + middle + right);
    }
    return rows;
}
