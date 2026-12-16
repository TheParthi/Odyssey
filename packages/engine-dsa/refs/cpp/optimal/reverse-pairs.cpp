static long long revPairs(vector<int>& a, vector<int>& buf, int lo, int hi) {
    if (hi - lo <= 1) return 0;
    int mid = (lo + hi) / 2;
    long long count = revPairs(a, buf, lo, mid) + revPairs(a, buf, mid, hi);
    int j = mid;
    for (int i = lo; i < mid; i++) {
        while (j < hi && (long long)a[i] > 2LL * a[j]) j++;
        count += j - mid;
    }
    int p = lo, q = mid;
    for (int k = lo; k < hi; k++) {
        buf[k] = (q >= hi || (p < mid && a[p] <= a[q])) ? a[p++] : a[q++];
    }
    for (int k = lo; k < hi; k++) a[k] = buf[k];
    return count;
}

int solve(vector<int>& nums) {
    vector<int> a = nums, buf(nums.size());
    return (int)revPairs(a, buf, 0, a.size());
}
