int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n + 1);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    function<int(int)> longestFrom = [&](int node) -> int {
        int best = 0;
        for (int next : adj[node]) best = max(best, 1 + longestFrom(next));
        return best;
    };
    int answer = 0;
    for (int s = 1; s <= n; s++) answer = max(answer, longestFrom(s));
    return answer;
}
