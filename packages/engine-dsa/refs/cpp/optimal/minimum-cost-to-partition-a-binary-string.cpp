static long long partBest(const vector<int>& pre, long long c1, long long c2, int lo, int len) {
    long long ones = pre[lo + len] - pre[lo];
    if (ones == 0) return c2;
    long long own = (long long)len * ones * c1;
    if (len % 2 == 1) return own;
    int half = len / 2;
    return min(own, partBest(pre, c1, c2, lo, half) + partBest(pre, c1, c2, lo + half, half));
}
int solve(string& s, int cost1, int cost2) {
    vector<int> pre(s.size() + 1, 0);
    for (size_t i = 0; i < s.size(); i++) pre[i + 1] = pre[i] + (s[i] == '1' ? 1 : 0);
    return (int)partBest(pre, cost1, cost2, 0, s.size());
}
