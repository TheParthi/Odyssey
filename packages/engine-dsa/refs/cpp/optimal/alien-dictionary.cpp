string solve(vector<string>& words, int k) {
    vector<vector<int>> adj(k);
    vector<int> indeg(k, 0);
    for (size_t i = 0; i + 1 < words.size(); i++) {
        const string& s = words[i];
        const string& t = words[i + 1];
        size_t j = 0;
        while (j < s.size() && j < t.size() && s[j] == t[j]) j++;
        if (j == s.size() || j == t.size()) {
            if (s.size() > t.size()) return "";
            continue;
        }
        int u = s[j] - 'a', v = t[j] - 'a';
        adj[u].push_back(v);
        indeg[v]++;
    }
    vector<int> ready;
    for (int c = 0; c < k; c++) if (indeg[c] == 0) ready.push_back(c);
    string order;
    while (!ready.empty()) {
        auto it = min_element(ready.begin(), ready.end());
        int u = *it;
        ready.erase(it);
        order += char('a' + u);
        for (int v : adj[u]) {
            if (--indeg[v] == 0) ready.push_back(v);
        }
    }
    return (int)order.size() == k ? order : "";
}
