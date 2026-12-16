vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> par(n, -2), order = {0};
    par[0] = -1;
    for (size_t i = 0; i < order.size(); i++) {
        int x = order[i];
        for (int y : adj[x]) if (par[y] == -2) { par[y] = x; order.push_back(y); }
    }
    vector<int> down1(n), down2(n, -1), from1(n, -1);
    for (int k = 0; k < n; k++) down1[k] = n - 1 - k;
    for (int i = n - 1; i > 0; i--) {
        int x = order[i], p = par[x], s = down1[x] + n;
        if (s > down1[p]) { down2[p] = down1[p]; down1[p] = s; from1[p] = x; }
        else if (s > down2[p]) down2[p] = s;
    }
    vector<int> up(n, -1), answer(n, 0);
    for (int i = 0; i < n; i++) {
        int x = order[i], p = par[x];
        if (p >= 0) {
            int side = from1[p] == x ? down2[p] : down1[p];
            up[x] = n + max(up[p], side);
        }
        answer[x] = n - 1 - (max(down1[x], up[x]) % n);
    }
    return answer;
}
