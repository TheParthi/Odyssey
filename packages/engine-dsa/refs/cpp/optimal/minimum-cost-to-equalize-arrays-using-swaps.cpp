int solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_map<int, int> diff;
    for (size_t i = 0; i < nums1.size(); i++) { diff[nums1[i]]++; diff[nums2[i]]--; }
    int cost = 0;
    for (auto& [v, d] : diff) {
        if (d % 2 != 0) return -1;
        if (d > 0) cost += d / 2;
    }
    return cost;
}
