vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<bool> used(nums2.size(), false);
    vector<int> out;
    for (int x : nums1)
        for (size_t j = 0; j < nums2.size(); j++)
            if (!used[j] && x == nums2[j]) {
                out.push_back(x);
                used[j] = true;
                break;
            }
    return out;
}
