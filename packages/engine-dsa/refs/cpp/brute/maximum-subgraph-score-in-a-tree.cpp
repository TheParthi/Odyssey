static int growScore(vector<vector<int>>& adj, vector<int>& good, int x, int from) {
    int score = good[x] == 1 ? 1 : -1;
    for (int y : adj[x]) {
        if (y != from) score += max(0, growScore(adj, good, y, x));
    }
    return score;
}

vector<int> solve(int n, vector<vector<int>>& edges, vector<int>& good) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> ans;
    for (int r = 0; r < n; r++) ans.push_back(growScore(adj, good, r, -1));
    return ans;
}
