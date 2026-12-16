int solve(vector<int>& boards, int painters, int time) {
    long long lo = 0, hi = 0;
    for (int b : boards) { lo = max(lo, (long long)b); hi += b; }
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        int used = 1;
        long long load = 0;
        for (int b : boards) {
            if (load + b > mid) { used++; load = b; }
            else load += b;
        }
        if (used <= painters) hi = mid;
        else lo = mid + 1;
    }
    return (int)((lo * time) % 10000003);
}
