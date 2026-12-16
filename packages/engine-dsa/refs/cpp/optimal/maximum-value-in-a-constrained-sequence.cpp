int solve(int n, vector<vector<int>>& restrictions, vector<int>& diff) {
    int top = 0;
    for (int d : diff) top += d;
    vector<int> lim(n, top);
    lim[0] = 0;
    for (auto& r : restrictions) lim[r[0]] = min(lim[r[0]], r[1]);
    for (int i = 1; i < n; i++) lim[i] = min(lim[i], lim[i - 1] + diff[i - 1]);
    for (int i = n - 2; i >= 0; i--) lim[i] = min(lim[i], lim[i + 1] + diff[i]);
    return *max_element(lim.begin(), lim.end());
}
