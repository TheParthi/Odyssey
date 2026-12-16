int solve(vector<int>& order) {
    int n = order.size();
    vector<int> left(n + 2), right(n + 2), below(n + 2, 0), above(n + 2, 0), depth(n + 2, 0);
    for (int v = 0; v <= n + 1; v++) { left[v] = v - 1; right[v] = v + 1; }
    for (int k = n - 1; k >= 0; k--) {
        int x = order[k];
        below[x] = left[x];
        above[x] = right[x];
        right[left[x]] = right[x];
        left[right[x]] = left[x];
    }
    int best = 0;
    for (int k = 0; k < n; k++) {
        int x = order[k];
        depth[x] = max(depth[below[x]], depth[above[x]]) + 1;
        best = max(best, depth[x]);
    }
    return best;
}
