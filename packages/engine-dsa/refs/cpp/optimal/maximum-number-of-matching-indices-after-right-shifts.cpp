int solve(vector<int>& nums1, vector<int>& nums2) {
    int n = nums1.size();
    unordered_map<int, vector<int>> where;
    for (int j = 0; j < n; j++) where[nums2[j]].push_back(j);
    vector<int> votes(max(n, 1), 0);
    int best = 0;
    for (int i = 0; i < n; i++) {
        auto it = where.find(nums1[i]);
        if (it == where.end()) continue;
        for (int j : it->second) {
            int shift = (j - i + n) % n;
            best = max(best, ++votes[shift]);
        }
    }
    return best;
}
