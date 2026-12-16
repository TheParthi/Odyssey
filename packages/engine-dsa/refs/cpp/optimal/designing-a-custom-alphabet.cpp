string solve(vector<string>& names) {
    vector<vector<int>> adj(26);
    vector<int> indeg(26, 0);
    for (size_t i = 0; i + 1 < names.size(); i++) {
        const string& a = names[i];
        const string& b = names[i + 1];
        size_t p = 0;
        while (p < a.size() && p < b.size() && a[p] == b[p]) p++;
        if (p == b.size()) return "";
        if (p < a.size()) { adj[a[p] - 'a'].push_back(b[p] - 'a'); indeg[b[p] - 'a']++; }
    }
    priority_queue<int, vector<int>, greater<int>> ready;
    for (int c = 0; c < 26; c++) if (indeg[c] == 0) ready.push(c);
    string order;
    while (!ready.empty()) {
        int c = ready.top(); ready.pop();
        order += char('a' + c);
        for (int y : adj[c]) if (--indeg[y] == 0) ready.push(y);
    }
    return order.size() < 26 ? "" : order;
}
