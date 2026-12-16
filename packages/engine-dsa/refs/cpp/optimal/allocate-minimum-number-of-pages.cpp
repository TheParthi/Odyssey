int solve(vector<int>& pages, int m) {
    if (m > (int)pages.size()) return -1;
    long long lo = 0, hi = 0;
    for (int p : pages) {
        lo = max(lo, (long long)p);
        hi += p;
    }
    while (lo < hi) {
        long long cap = (lo + hi) / 2;
        int students = 1;
        long long load = 0;
        for (int p : pages) {
            if (load + p > cap) {
                students++;
                load = 0;
            }
            load += p;
        }
        if (students <= m) hi = cap; else lo = cap + 1;
    }
    return (int)lo;
}
