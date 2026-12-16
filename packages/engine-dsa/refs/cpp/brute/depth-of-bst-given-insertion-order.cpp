int solve(vector<int>& order) {
    int n = order.size();
    if (n == 0) return 0;
    vector<int> val(n), left(n, -1), right(n, -1);
    val[0] = order[0];
    int best = 1;
    for (int k = 1; k < n; k++) {
        int x = order[k];
        int cur = 0, d = 1;
        while (true) {
            d++;
            if (x < val[cur]) {
                if (left[cur] == -1) { left[cur] = k; break; }
                cur = left[cur];
            } else {
                if (right[cur] == -1) { right[cur] = k; break; }
                cur = right[cur];
            }
        }
        val[k] = x;
        best = max(best, d);
    }
    return best;
}
