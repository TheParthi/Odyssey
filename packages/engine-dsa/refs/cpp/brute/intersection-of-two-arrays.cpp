vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> res;
    for (size_t i = 0; i < nums1.size(); i++) {
        bool found = false;
        for (size_t j = 0; j < nums2.size(); j++) {
            if (nums1[i] == nums2[j]) { found = true; break; }
        }
        if (found && find(res.begin(), res.end(), nums1[i]) == res.end()) res.push_back(nums1[i]);
    }
    return res;
}
