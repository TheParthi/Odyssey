vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_map<int, vector<int>> where;
    for (int j = (int)nums2.size() - 1; j >= 0; j--) where[nums2[j]].push_back(j);
    vector<int> out;
    for (int x : nums1) {
        auto& v = where[x];
        out.push_back(v.back());
        v.pop_back();
    }
    return out;
}
