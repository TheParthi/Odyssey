struct SimilarPathB {
    int n, m, best;
    vector<string> names, target;
    vector<vector<int>> adj;
    vector<int> path, bestPath;
    void walk(int cost) {
        if ((int)path.size() == m) {
            if (cost < best) { best = cost; bestPath = path; }
            return;
        }
        vector<int> choices;
        if (path.empty()) { for (int c = 0; c < n; c++) choices.push_back(c); }
        else choices = adj[path.back()];
        for (int c : choices) {
            path.push_back(c);
            walk(cost + (names[c] == target[path.size() - 1] ? 0 : 1));
            path.pop_back();
        }
    }
};

vector<int> solve(int n, vector<vector<int>>& roads, vector<string>& names, vector<string>& target) {
    SimilarPathB w;
    w.n = n; w.m = target.size(); w.best = w.m + 1; w.names = names; w.target = target;
    w.adj.assign(n, {});
    for (auto& r : roads) { w.adj[r[0]].push_back(r[1]); w.adj[r[1]].push_back(r[0]); }
    for (auto& l : w.adj) sort(l.begin(), l.end());
    w.walk(0);
    return w.bestPath;
}
