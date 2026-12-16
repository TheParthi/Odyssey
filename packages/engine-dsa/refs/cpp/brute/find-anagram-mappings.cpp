vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<bool> used(nums2.size(), false);
    vector<int> out;
    for (size_t i = 0; i < nums1.size(); i++) {
        for (size_t j = 0; j < nums2.size(); j++) {
            if (!used[j] && nums2[j] == nums1[i]) {
                used[j] = true;
                out.push_back(j);
                break;
            }
        }
    }
    return out;
}
