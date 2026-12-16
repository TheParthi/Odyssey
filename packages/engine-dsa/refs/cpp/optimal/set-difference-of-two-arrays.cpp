vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> res;
    size_t i = 0, j = 0;
    while (i < nums1.size() || j < nums2.size()) {
        long long a = i < nums1.size() ? nums1[i] : LLONG_MAX;
        long long b = j < nums2.size() ? nums2[j] : LLONG_MAX;
        long long v = min(a, b);
        if (a != b) res.push_back((int)v);
        while (i < nums1.size() && nums1[i] == v) i++;
        while (j < nums2.size() && nums2[j] == v) j++;
    }
    return res;
}
