vector<int> solve(vector<int>& nums1, vector<int>& nums2, int k) {
    vector<int> sums;
    for (int x : nums1) for (int y : nums2) sums.push_back(x + y);
    sort(sums.begin(), sums.end(), greater<int>());
    if ((int)sums.size() > k) sums.resize(k);
    return sums;
}
