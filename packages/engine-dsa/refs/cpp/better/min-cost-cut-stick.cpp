static int cutF(const vector<int>& c, vector<vector<int>>& memo, int i, int j) {
    if (i > j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    int best = INT_MAX;
    for (int p = i; p <= j; p++) best = min(best, c[j + 1] - c[i - 1] + cutF(c, memo, i, p - 1) + cutF(c, memo, p + 1, j));
    return memo[i][j] = best;
}

int solve(int n, vector<int>& cuts) {
    vector<int> c;
    c.push_back(0);
    vector<int> sorted = cuts;
    sort(sorted.begin(), sorted.end());
    for (int x : sorted) c.push_back(x);
    c.push_back(n);
    vector<vector<int>> memo(c.size(), vector<int>(c.size(), -1));
    return cutF(c, memo, 1, (int)c.size() - 2);
}
