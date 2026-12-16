int solve(int hp, vector<int>& damage, vector<int>& requirement) {
    int n = damage.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + damage[i];
    long long total = 0;
    for (int i = 0; i < n; i++) {
        long long need = pre[i + 1] + requirement[i] - (long long)hp;
        int lo = 0, hi = i + 1;
        while (lo < hi) {
            int mid = (lo + hi) >> 1;
            if (pre[mid] >= need) hi = mid; else lo = mid + 1;
        }
        total += i + 1 - lo;
    }
    return (int)total;
}
