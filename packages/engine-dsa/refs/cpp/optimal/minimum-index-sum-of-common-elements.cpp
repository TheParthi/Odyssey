int solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_map<int, int> first;
    for (int j = 0; j < (int)nums2.size(); j++) first.emplace(nums2[j], j);
    int best = -1;
    for (int i = 0; i < (int)nums1.size(); i++) {
        auto it = first.find(nums1[i]);
        if (it != first.end()) {
            int sum = i + it->second;
            if (best == -1 || sum < best) best = sum;
        }
    }
    return best;
}
