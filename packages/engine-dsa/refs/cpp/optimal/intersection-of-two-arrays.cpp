vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_set<int> left(nums1.begin(), nums1.end());
    vector<int> res;
    for (int x : nums2) if (left.erase(x)) res.push_back(x);
    return res;
}
