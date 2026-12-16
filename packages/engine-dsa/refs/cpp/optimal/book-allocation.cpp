int solve(vector<int>& pages, int students) {
    if (students > (int)pages.size()) return -1;
    int lo = 0, hi = 0;
    for (int p : pages) { lo = max(lo, p); hi += p; }
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int count = 1, load = 0;
        for (int p : pages) {
            if (load + p > mid) { count++; load = p; }
            else load += p;
        }
        if (count <= students) hi = mid - 1;
        else lo = mid + 1;
    }
    return lo;
}
