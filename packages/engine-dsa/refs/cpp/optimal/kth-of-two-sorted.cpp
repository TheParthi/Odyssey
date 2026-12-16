int solve(vector<int>& a, vector<int>& b, int k) {
    if (a.size() > b.size()) return solve(b, a, k);
    int m = a.size(), n = b.size();
    int lo = max(0, k - n), hi = min(k, m);
    while (true) {
        int cutA = (lo + hi) >> 1;
        int cutB = k - cutA;
        long long leftA = cutA > 0 ? a[cutA - 1] : LLONG_MIN;
        long long leftB = cutB > 0 ? b[cutB - 1] : LLONG_MIN;
        long long rightA = cutA < m ? a[cutA] : LLONG_MAX;
        long long rightB = cutB < n ? b[cutB] : LLONG_MAX;
        if (leftA <= rightB && leftB <= rightA) return (int)max(leftA, leftB);
        if (leftA > rightB) hi = cutA - 1;
        else lo = cutA + 1;
    }
}
