vector<vector<int>> solve(vector<int>& nums1, vector<int>& nums2, int k) {
    vector<tuple<long long, int, int>> pairs;
    for (int i = 0; i < (int)nums1.size(); i++)
        for (int j = 0; j < (int)nums2.size(); j++) pairs.push_back({(long long)nums1[i] + nums2[j], i, j});
    sort(pairs.begin(), pairs.end());
    vector<vector<int>> out;
    for (int t = 0; t < k && t < (int)pairs.size(); t++) out.push_back({nums1[get<1>(pairs[t])], nums2[get<2>(pairs[t])]});
    return out;
}
