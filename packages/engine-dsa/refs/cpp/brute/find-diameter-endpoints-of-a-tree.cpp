string solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (int k = 0; k < n; k++)
        for (auto& e : edges) { if (e[0] == k) adj[k].push_back(e[1]); else if (e[1] == k) adj[k].push_back(e[0]); }
    vector<int> ecc(n);
    int D = 0;
    for (int src = 0; src < n; src++) {
        vector<int> d(n, -1), queue{src};
        d[src] = 0;
        for (size_t h = 0; h < queue.size(); h++) {
            int x = queue[h];
            for (int y : adj[x]) if (d[y] == -1) { d[y] = d[x] + 1; queue.push_back(y); }
        }
        ecc[src] = *max_element(d.begin(), d.end());
        D = max(D, ecc[src]);
    }
    string out;
    for (int e : ecc) out += e == D ? '1' : '0';
    return out;
}
