vector<vector<int>> solve(string& text, vector<string>& words) {
    vector<map<char, int>> kids(1);
    vector<bool> end(1, false);
    for (auto& w : words) {
        int node = 0;
        for (char c : w) {
            auto it = kids[node].find(c);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][c] = nx; kids.push_back({}); end.push_back(false); }
            else nx = it->second;
            node = nx;
        }
        end[node] = true;
    }
    vector<vector<int>> pairs;
    for (int i = 0; i < (int)text.size(); i++) {
        int node = 0;
        for (int j = i; j < (int)text.size(); j++) {
            auto it = kids[node].find(text[j]);
            if (it == kids[node].end()) break;
            node = it->second;
            if (end[node]) pairs.push_back({i, j});
        }
    }
    return pairs;
}
