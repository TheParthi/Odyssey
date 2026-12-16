int solve(vector<int>& nums1, vector<int>& nums2) {
    int count = 0;
    int n = (int) nums1.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (nums1[i] + nums1[j] > nums2[i] + nums2[j]) {
                count++;
            }
        }
    }
    return count;
}
