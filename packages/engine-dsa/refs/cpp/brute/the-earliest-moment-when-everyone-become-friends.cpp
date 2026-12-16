int solve(int n, vector<vector<int>>& logs) {
    vector<vector<int>> order = logs;
    stable_sort(order.begin(), order.end(), [](const vector<int>& p, const vector<int>& q) { return p[0] < q[0]; });
    vector<vector<int>> adj(n);
    for (auto& l : order) {
        adj[l[1]].push_back(l[2]);
        adj[l[2]].push_back(l[1]);
        vector<bool> seen(n, false);
        seen[0] = true;
        deque<int> queue{0};
        int count = 1;
        while (!queue.empty()) {
            int x = queue.front(); queue.pop_front();
            for (int y : adj[x]) if (!seen[y]) { seen[y] = true; count++; queue.push_back(y); }
        }
        if (count == n) return l[0];
    }
    return -1;
}
