vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n - 1; r++) {
        string line;
        for (int c = 0; c < 2 * n - 1; c++) {
            line += to_string(n - min({r, c, 2 * n - 2 - r, 2 * n - 2 - c}));
        }
        line.erase(line.find_last_not_of(' ') + 1);
        rows.push_back(line);
    }
    return rows;
}
