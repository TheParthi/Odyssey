double solve(vector<int>& buckets, int loss) {
    vector<int> b = buckets;
    sort(b.begin(), b.end());
    double keep = 100 - loss;
    int n = (int) b.size();
    for (int k = 1; k < n; k++) {
        double below = 0;
        for (int i = 0; i < k; i++) {
            below += b[i];
        }
        double above = 0;
        for (int i = k; i < n; i++) {
            above += b[i];
        }
        double level = (above * keep + below * 100) / ((n - k) * keep + k * 100);
        if (level >= b[k - 1] && level <= b[k]) {
            return level;
        }
    }
    return b[0];
}
