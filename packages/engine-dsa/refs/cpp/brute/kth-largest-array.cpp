int solve(vector<int>& nums, int k) {
    vector<int> a(nums);
    sort(a.begin(), a.end(), greater<int>());
    return a[k - 1];
}
