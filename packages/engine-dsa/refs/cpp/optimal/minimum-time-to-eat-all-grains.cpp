int solve(vector<int>& hens, vector<int>& grains) {
    sort(hens.begin(), hens.end());
    sort(grains.begin(), grains.end());
    int g = grains.size();
    auto canEat = [&](long long t) {
        int j = 0;
        for (int h : hens) {
            if (j == g) return true;
            long long reach = h + t;
            if (grains[j] < h) {
                long long d = (long long)h - grains[j];
                if (d > t) return false;
                reach = max(h + t - 2 * d, h + (t - d) / 2);
            }
            while (j < g && grains[j] <= reach) j++;
        }
        return j == g;
    };
    long long lo = 0, hi = llabs((long long)hens[0] - grains[0]) + (long long)grains[g - 1] - grains[0];
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        if (canEat(mid)) hi = mid; else lo = mid + 1;
    }
    return (int)lo;
}
