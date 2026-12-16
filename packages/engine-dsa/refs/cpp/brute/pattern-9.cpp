vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n; r++) {
        string line;
        for (int c = 0; c < 2 * n - 1; c++) {
            line += abs(c - (n - 1)) <= (r < n ? r : 2 * n - 1 - r) ? "*" : " ";
        }
        line.erase(line.find_last_not_of(' ') + 1);
        rows.push_back(line);
    }
    return rows;
}
