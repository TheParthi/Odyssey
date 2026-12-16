vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string line;
        for (int c = 0; c < 2 * n; c++) {
            line += c <= r ? to_string(c + 1) : c >= 2 * n - 1 - r ? to_string(2 * n - c) : " ";
        }
        line.erase(line.find_last_not_of(' ') + 1);
        rows.push_back(line);
    }
    return rows;
}
