int solve(vector<vector<int>>& edges) {
    int n = edges.size();
    vector<vector<int>> kids(n);
    for (int i = 1; i < n; i++) kids[edges[i][0]].push_back(i);
    vector<int> order = {0};
    for (size_t h = 0; h < order.size(); h++) for (int c : kids[order[h]]) order.push_back(c);
    vector<int> fr(n, 0), best(n, 0);
    for (int k = n - 1; k >= 0; k--) {
        int x = order[k];
        for (int c : kids[x]) fr[x] += best[c];
        best[x] = fr[x];
        for (int c : kids[x]) best[x] = max(best[x], fr[x] - best[c] + fr[c] + edges[c][1]);
    }
    return best[0];
}
