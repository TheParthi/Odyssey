int solve(vector<int>& prices, vector<int>& profits) {
    int n = prices.size(), m = 0;
    for (int p : prices) m = max(m, p);
    vector<int> lt(m + 1, 0), rt(m + 1, 0), bl(n, 0), br(n, 0);
    for (int i = 0; i < n; i++) {
        int got = 0;
        for (int j = prices[i] - 1; j > 0; j -= j & -j) got = max(got, lt[j]);
        bl[i] = got;
        for (int j = prices[i]; j <= m; j += j & -j) lt[j] = max(lt[j], profits[i]);
    }
    for (int i = n - 1; i >= 0; i--) {
        int q = m + 1 - prices[i], got = 0;
        for (int j = q - 1; j > 0; j -= j & -j) got = max(got, rt[j]);
        br[i] = got;
        for (int j = q; j <= m; j += j & -j) rt[j] = max(rt[j], profits[i]);
    }
    int ans = -1;
    for (int i = 0; i < n; i++) if (bl[i] > 0 && br[i] > 0) ans = max(ans, bl[i] + profits[i] + br[i]);
    return ans;
}
