vector<string> solve(vector<string>& board) {
    vector<string> b = board;
    vector<pair<int, int>> blanks;
    for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++) if (b[r][c] == '.') blanks.push_back({r, c});
    vector<vector<pair<int, int>>> groups;
    for (int i = 0; i < 4; i++) {
        vector<pair<int, int>> row, col, box;
        for (int k = 0; k < 4; k++) {
            row.push_back({i, k});
            col.push_back({k, i});
            box.push_back({2 * (i / 2) + k / 2, 2 * (i % 2) + k % 2});
        }
        groups.push_back(row);
        groups.push_back(col);
        groups.push_back(box);
    }
    int total = blanks.size();
    long long limit = 1LL << (2 * total);
    for (long long code = 0; code < limit; code++) {
        for (int k = 0; k < total; k++) b[blanks[k].first][blanks[k].second] = char('1' + ((code >> (2 * (total - 1 - k))) & 3));
        bool ok = true;
        for (auto& g : groups) {
            set<char> s;
            for (auto& p : g) s.insert(b[p.first][p.second]);
            if (s.size() != 4) {
                ok = false;
                break;
            }
        }
        if (ok) return b;
    }
    return {};
}
