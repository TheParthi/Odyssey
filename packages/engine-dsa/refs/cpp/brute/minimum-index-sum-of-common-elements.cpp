int solve(vector<int>& nums1, vector<int>& nums2) {
    int best = -1;
    for (int i = 0; i < (int)nums1.size(); i++) {
        for (int j = 0; j < (int)nums2.size(); j++) {
            if (nums1[i] == nums2[j] && (best == -1 || i + j < best)) best = i + j;
        }
    }
    return best;
}
