int solve(vector<int>& favorite) {
    int n = favorite.size();
    vector<int> indeg(n, 0), depth(n, 0);
    for (int f : favorite) indeg[f]++;
    queue<int> q;
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.push(i);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        int v = favorite[u];
        depth[v] = max(depth[v], depth[u] + 1);
        if (--indeg[v] == 0) q.push(v);
    }
    int bigCycle = 0, pairs = 0;
    for (int i = 0; i < n; i++) {
        if (indeg[i] == 0) continue;
        int len = 0, cur = i;
        while (indeg[cur] > 0) { indeg[cur] = 0; len++; cur = favorite[cur]; }
        if (len == 2) pairs += 2 + depth[i] + depth[favorite[i]];
        else bigCycle = max(bigCycle, len);
    }
    return max(bigCycle, pairs);
}
