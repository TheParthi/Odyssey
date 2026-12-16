int solve(vector<int>& bloom, int k, int m) {
    if ((long long)m * k > (long long)bloom.size()) return -1;
    int lo = *min_element(bloom.begin(), bloom.end());
    int hi = *max_element(bloom.begin(), bloom.end());
    int ans = hi;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int run = 0, made = 0;
        for (int day : bloom) {
            if (day <= mid) {
                if (++run == k) { made++; run = 0; }
            } else run = 0;
        }
        if (made >= m) { ans = mid; hi = mid - 1; }
        else lo = mid + 1;
    }
    return ans;
}
