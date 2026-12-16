vector<optional<int>> solve(vector<vector<string>>& ops) {
    vector<array<int, 26>> kids(1);
    kids[0].fill(-1);
    vector<int> pass(1, 0), end(1, 0);
    auto find = [&](const string& w) {
        int node = 0;
        for (char c : w) { node = kids[node][c - 'a']; if (node == -1) return -1; }
        return node;
    };
    vector<optional<int>> out;
    for (auto& o : ops) {
        const string& op = o[0];
        const string& w = o[1];
        if (op == "insert") {
            int node = 0;
            for (char c : w) {
                if (kids[node][c - 'a'] == -1) {
                    kids[node][c - 'a'] = kids.size();
                    array<int, 26> a; a.fill(-1);
                    kids.push_back(a); pass.push_back(0); end.push_back(0);
                }
                node = kids[node][c - 'a'];
                pass[node]++;
            }
            end[node]++;
            out.push_back(nullopt);
        } else if (op == "erase") {
            int node = 0;
            for (char c : w) { node = kids[node][c - 'a']; pass[node]--; }
            end[node]--;
            out.push_back(nullopt);
        } else {
            int node = find(w);
            out.push_back(node == -1 ? 0 : (op == "countWordsEqualTo" ? end[node] : pass[node]));
        }
    }
    return out;
}
