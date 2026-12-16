vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string line;
        for (int c = 0; c < n; c++) {
            line += c <= r ? to_string((r + c + 1) % 2) : " ";
        }
        line.erase(line.find_last_not_of(' ') + 1);
        rows.push_back(line);
    }
    return rows;
}
