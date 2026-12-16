vector<vector<string>> solve(vector<string>& products, string& searchWord) {
    vector<string> sorted = products;
    sort(sorted.begin(), sorted.end());
    vector<map<char, int>> kids(1);
    vector<vector<string>> top(1);
    for (auto& w : sorted) {
        int node = 0;
        for (char c : w) {
            auto it = kids[node].find(c);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][c] = nx; kids.push_back({}); top.push_back({}); }
            else nx = it->second;
            node = nx;
            if (top[node].size() < 3) top[node].push_back(w);
        }
    }
    vector<vector<string>> out;
    int node = 0;
    for (char c : searchWord) {
        if (node != -1) {
            auto it = kids[node].find(c);
            node = it == kids[node].end() ? -1 : it->second;
        }
        out.push_back(node == -1 ? vector<string>{} : top[node]);
    }
    return out;
}
