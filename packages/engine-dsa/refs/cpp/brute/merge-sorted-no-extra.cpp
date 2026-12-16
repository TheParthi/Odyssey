vector<int> solve(vector<int>& nums1, int m, vector<int>& nums2, int n) {
    if ((int)nums1.size() < m + n) nums1.resize(m + n);
    for (int j = 0; j < n; j++) nums1[m + j] = nums2[j];
    sort(nums1.begin(), nums1.end());
    return nums1;
}
