int solve(int n, vector<vector<int>>& edges, vector<int>& nums) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> parent(n, -1);
    vector<int> queue = {0};
    for (size_t h = 0; h < queue.size(); h++) {
        int x = queue[h];
        for (int y : adj[x]) {
            if (y != parent[x]) {
                parent[y] = x;
                queue.push_back(y);
            }
        }
    }
    int total = 0;
    for (int v = 1; v < n; v++) {
        for (int a = parent[v]; a != -1; a = parent[a]) {
            long long p = (long long)nums[v] * nums[a];
            long long r = llround(sqrt((double)p));
            if (r * r == p) total++;
        }
    }
    return total;
}
