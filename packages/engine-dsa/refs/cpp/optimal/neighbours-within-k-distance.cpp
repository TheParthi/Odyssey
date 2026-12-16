vector<int> solve(vector<int>& nums, int k) {
    vector<long long> a(nums.begin(), nums.end());
    sort(a.begin(), a.end());
    vector<int> out;
    for (int x : nums) {
        auto l = lower_bound(a.begin(), a.end(), (long long)x - k);
        auto r = upper_bound(l, a.end(), (long long)x + k);
        out.push_back((int)(r - l));
    }
    return out;
}
