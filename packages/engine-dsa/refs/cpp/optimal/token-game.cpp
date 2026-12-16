string solve(int n, int k, vector<int>& moves) {
    vector<bool> win(k + 1, false);
    for (int t = 1; t <= k; t++)
        for (int i = 0; i < n; i++) {
            if (moves[i] > t) break;
            if (!win[t - moves[i]]) { win[t] = true; break; }
        }
    return win[k] ? "First" : "Second";
}
