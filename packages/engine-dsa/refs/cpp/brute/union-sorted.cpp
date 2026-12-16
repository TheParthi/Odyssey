vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> all = nums1, out;
    all.insert(all.end(), nums2.begin(), nums2.end());
    for (int x : all)
        if (find(out.begin(), out.end(), x) == out.end()) out.push_back(x);
    sort(out.begin(), out.end());
    return out;
}
