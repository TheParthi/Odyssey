static long long rideMemo(vector<int>& lane1, vector<int>& lane2, vector<array<array<long long, 3>, 2>>& memo, vector<array<array<bool, 3>, 2>>& has, int i, int lane, int k) {
    if (has[i][lane][k]) return memo[i][lane][k];
    long long v = lane == 0 ? lane1[i] : lane2[i];
    if (i == (int)lane1.size() - 1) return v;
    long long go = max(0LL, rideMemo(lane1, lane2, memo, has, i + 1, lane, k));
    if (k > 0) go = max(go, rideMemo(lane1, lane2, memo, has, i + 1, 1 - lane, k - 1));
    has[i][lane][k] = true;
    memo[i][lane][k] = v + go;
    return v + go;
}

int solve(vector<int>& lane1, vector<int>& lane2) {
    int n = lane1.size();
    vector<array<array<long long, 3>, 2>> memo(n);
    vector<array<array<bool, 3>, 2>> has(n);
    for (auto& a : has) for (auto& b : a) b.fill(false);
    long long best = LLONG_MIN;
    for (int s = n - 1; s >= 0; s--)
        best = max(best, max(rideMemo(lane1, lane2, memo, has, s, 0, 2), rideMemo(lane1, lane2, memo, has, s, 1, 1)));
    return (int)best;
}
