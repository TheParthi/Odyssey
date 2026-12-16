int solve(vector<int>& forward, vector<int>& backward, vector<int>& queries) {
    int n = forward.size();
    vector<long long> pf(n + 1, 0), pb(n + 1, 0);
    for (int i = 0; i < n; i++) {
        pf[i + 1] = pf[i] + forward[i];
        pb[i + 1] = pb[i] + backward[i];
    }
    long long total = 0;
    int at = 0;
    for (int to : queries) {
        long long ahead = pf[to] - pf[at];
        if (at > to) ahead += pf[n];
        long long behind = pb[at + 1] - pb[to + 1];
        if (at < to) behind += pb[n];
        total += min(ahead, behind);
        at = to;
    }
    return (int)total;
}
