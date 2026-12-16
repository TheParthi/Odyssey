vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    unordered_set<int> inA(nums1.begin(), nums1.end());
    unordered_set<int> inB(nums2.begin(), nums2.end());
    vector<int> result;
    for (int x : inA) if (!inB.count(x)) result.push_back(x);
    for (int x : inB) if (!inA.count(x)) result.push_back(x);
    sort(result.begin(), result.end());
    return result;
}
