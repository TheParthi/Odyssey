vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    int best = -1;
    vector<int> pair = {0, 1};
    for (size_t i = 0; i < nums1.size(); i++) {
        for (size_t j = i + 1; j < nums1.size(); j++) {
            int d = abs(nums1[i] - nums1[j]) + abs(nums2[i] - nums2[j]);
            if (best == -1 || d < best) {
                best = d;
                pair = {(int)i, (int)j};
            }
        }
    }
    return pair;
}
