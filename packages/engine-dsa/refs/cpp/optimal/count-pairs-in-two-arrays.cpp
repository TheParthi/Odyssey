int solve(vector<int>& nums1, vector<int>& nums2) {
    int n = nums1.size();
    vector<long long> d(n);
    for (int i = 0; i < n; i++) d[i] = (long long)nums1[i] - nums2[i];
    sort(d.begin(), d.end());
    long long count = 0;
    for (int i = 0; i < n; i++) {
        int lo = i + 1, hi = n;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (d[i] + d[mid] > 0) hi = mid; else lo = mid + 1;
        }
        count += n - lo;
    }
    return (int)count;
}
