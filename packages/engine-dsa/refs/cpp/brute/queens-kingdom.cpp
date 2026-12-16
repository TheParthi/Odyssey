static void qkPick(int from, int n, int k, vector<int>& parent, vector<int>& chosen, int& best) {
    if ((int)chosen.size() == k) {
        int total = 0;
        for (int c : chosen) {
            int up = parent[c];
            while (up != 0) {
                if (find(chosen.begin(), chosen.end(), up) == chosen.end()) total++;
                up = parent[up];
            }
        }
        best = max(best, total);
        return;
    }
    for (int c = from; c <= n; c++) {
        chosen.push_back(c);
        qkPick(c + 1, n, k, parent, chosen, best);
        chosen.pop_back();
    }
}

int solve(int k, vector<vector<int>>& edges) {
    int n = edges.size() + 1;
    vector<vector<int>> adj(n + 1);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n + 1, 0), order = {1};
    for (size_t i = 0; i < order.size(); i++) {
        int c = order[i];
        for (int w : adj[c]) if (w != parent[c]) { parent[w] = c; order.push_back(w); }
    }
    int best = 0;
    vector<int> chosen;
    qkPick(1, n, k, parent, chosen, best);
    return best;
}
