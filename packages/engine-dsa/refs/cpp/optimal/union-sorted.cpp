vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> out;
    size_t i = 0, j = 0;
    while (i < nums1.size() || j < nums2.size()) {
        int next;
        if (j >= nums2.size() || (i < nums1.size() && nums1[i] <= nums2[j])) next = nums1[i++];
        else next = nums2[j++];
        if (out.empty() || out.back() != next) out.push_back(next);
    }
    return out;
}
