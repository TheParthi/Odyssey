static bool canEat(const vector<int>& hens, const vector<int>& grains, long long t) {
    size_t j = 0;
    for (int h : hens) {
        if (j == grains.size()) {
            return true;
        }
        long long reach = (long long) h + t;
        if (grains[j] < h) {
            long long d = (long long) h - grains[j];
            if (d > t) {
                return false;
            }
            reach = max(h + t - 2 * d, h + (t - d) / 2);
        }
        while (j < grains.size() && grains[j] <= reach) {
            j++;
        }
    }
    return j == grains.size();
}

int solve(vector<int>& hens, vector<int>& grains) {
    sort(hens.begin(), hens.end());
    sort(grains.begin(), grains.end());
    long long t = 0;
    while (true) {
        if (canEat(hens, grains, t)) {
            return (int) t;
        }
        t++;
    }
}
