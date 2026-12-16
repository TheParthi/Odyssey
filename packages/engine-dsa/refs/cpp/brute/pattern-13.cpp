vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string line;
        for (int c = 0; c < n; c++) {
            if (c > 0) line += " ";
            line += c <= r ? to_string(r * (r + 1) / 2 + c + 1) : "";
        }
        line.erase(line.find_last_not_of(' ') + 1);
        rows.push_back(line);
    }
    return rows;
}
