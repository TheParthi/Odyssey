vector<int> solve(vector<int>& nums) {
    int mx = *max_element(nums.begin(), nums.end());
    int bits = 0;
    for (long long t = mx; t > 0; t >>= 1) bits++;
    if (bits == 0) bits = 1;
    long long limit = 1LL << ((bits + 1) / 2);
    vector<long long> pals;
    for (long long h = 1; h < limit; h++) {
        long long full = h, odd = h;
        for (long long t = h; t > 0; t >>= 1) full = (full << 1) | (t & 1);
        for (long long t = h >> 1; t > 0; t >>= 1) odd = (odd << 1) | (t & 1);
        pals.push_back(full);
        pals.push_back(odd);
    }
    sort(pals.begin(), pals.end());
    vector<int> ans;
    for (int xi : nums) {
        long long x = xi;
        int lo = 0, hi = pals.size() - 1;
        while (lo < hi) {
            int mid = (lo + hi) >> 1;
            if (pals[mid] < x) lo = mid + 1; else hi = mid;
        }
        long long above = pals[lo] - x;
        long long below = lo > 0 ? x - pals[lo - 1] : above;
        ans.push_back((int)min(above, below));
    }
    return ans;
}
