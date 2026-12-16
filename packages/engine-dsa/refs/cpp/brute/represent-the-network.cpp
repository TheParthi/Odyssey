vector<string> solve(int n, vector<vector<int>>& edges) {
    vector<string> lines;
    for (int i = 0; i < n; i++) {
        string row;
        for (int j = 0; j < n; j++) {
            int bit = 0;
            for (auto& e : edges) if (e[0] == i && e[1] == j) bit = 1;
            if (j > 0) row += ' ';
            row += to_string(bit);
        }
        lines.push_back(row);
    }
    for (int i = 0; i < n; i++) {
        string text = to_string(i) + ":";
        for (int j = 0; j < n; j++) {
            for (auto& e : edges) if (e[0] == i && e[1] == j) text += " " + to_string(j);
        }
        lines.push_back(text);
    }
    return lines;
}
