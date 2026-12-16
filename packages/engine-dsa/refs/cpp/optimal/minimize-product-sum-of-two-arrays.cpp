int solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> a = nums1, b = nums2;
    sort(a.begin(), a.end());
    sort(b.rbegin(), b.rend());
    long long total = 0;
    for (size_t i = 0; i < a.size(); i++) total += (long long)a[i] * b[i];
    return (int)total;
}
