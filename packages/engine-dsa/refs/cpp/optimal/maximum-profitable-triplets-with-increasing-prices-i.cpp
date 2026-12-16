int solve(vector<int>& prices, vector<int>& profits) {
    int n = prices.size();
    vector<int> sorted = prices;
    sort(sorted.begin(), sorted.end());
    sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());
    int m = sorted.size();
    vector<int> left(m + 1, 0), right(m + 1, 0), bestLeft(n, 0);
    int best = -1;
    auto rank = [&](int p) { return int(lower_bound(sorted.begin(), sorted.end(), p) - sorted.begin()) + 1; };
    for (int i = 0; i < n; i++) {
        int r = rank(prices[i]), top = 0;
        for (int k = r - 1; k > 0; k -= k & -k) top = max(top, left[k]);
        bestLeft[i] = top;
        for (int k = r; k <= m; k += k & -k) left[k] = max(left[k], profits[i]);
    }
    for (int i = n - 1; i >= 0; i--) {
        int r = m + 1 - rank(prices[i]), top = 0;
        for (int k = r - 1; k > 0; k -= k & -k) top = max(top, right[k]);
        if (bestLeft[i] > 0 && top > 0) best = max(best, bestLeft[i] + profits[i] + top);
        for (int k = r; k <= m; k += k & -k) right[k] = max(right[k], profits[i]);
    }
    return best;
}
