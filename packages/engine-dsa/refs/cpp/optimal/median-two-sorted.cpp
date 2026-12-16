double solve(vector<int>& arr1, vector<int>& arr2) {
    vector<int>& a = arr1.size() <= arr2.size() ? arr1 : arr2;
    vector<int>& b = arr1.size() <= arr2.size() ? arr2 : arr1;
    int m = a.size(), n = b.size();
    int total = m + n;
    int half = (total + 1) / 2;
    int lo = 0, hi = m;
    const double INF = numeric_limits<double>::infinity();
    while (true) {
        int cut1 = lo + (hi - lo) / 2;
        int cut2 = half - cut1;
        double l1 = cut1 > 0 ? a[cut1 - 1] : -INF;
        double r1 = cut1 < m ? a[cut1] : INF;
        double l2 = cut2 > 0 ? b[cut2 - 1] : -INF;
        double r2 = cut2 < n ? b[cut2] : INF;
        if (l1 <= r2 && l2 <= r1) {
            if (total % 2 == 1) return max(l1, l2);
            return (max(l1, l2) + min(r1, r2)) / 2;
        }
        if (l1 > r2) hi = cut1 - 1;
        else lo = cut1 + 1;
    }
}
