int solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_map<long long, int> first;
    first[0] = -1;
    long long pre = 0;
    int best = 0;
    for (int j = 0; j < (int)nums1.size(); j++) {
        pre += (long long)nums1[j] - nums2[j];
        auto it = first.find(pre);
        if (it != first.end()) best = max(best, j - it->second);
        else first[pre] = j;
    }
    return best;
}
