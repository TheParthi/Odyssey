string solve(vector<string>& names) {
    vector<vector<int>> adj(26);
    vector<int> indeg(26, 0);
    for (size_t i = 0; i < names.size(); i++) {
        for (size_t j = i + 1; j < names.size(); j++) {
            const string& a = names[i];
            const string& b = names[j];
            size_t p = 0;
            while (p < a.size() && p < b.size() && a[p] == b[p]) p++;
            if (p == b.size()) return "";
            if (p < a.size()) {
                int x = a[p] - 'a', y = b[p] - 'a';
                adj[x].push_back(y);
                indeg[y]++;
            }
        }
    }
    vector<int> left;
    for (int c = 0; c < 26; c++) left.push_back(c);
    string order;
    while (!left.empty()) {
        int at = -1;
        for (int k = 0; k < (int)left.size(); k++) if (indeg[left[k]] == 0) { at = k; break; }
        if (at == -1) return "";
        int pick = left[at];
        left.erase(left.begin() + at);
        order += (char)('a' + pick);
        for (int y : adj[pick]) indeg[y]--;
    }
    return order;
}
