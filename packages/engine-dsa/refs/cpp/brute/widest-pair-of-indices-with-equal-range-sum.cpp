int solve(vector<int>& nums1, vector<int>& nums2) {
    int best = 0;
    int n = nums1.size();
    for (int i = 0; i < n; i++) {
        long long gap = 0;
        for (int j = i; j < n; j++) {
            gap += nums1[j] - nums2[j];
            if (gap == 0 && j - i + 1 > best) {
                best = j - i + 1;
            }
        }
    }
    return best;
}
