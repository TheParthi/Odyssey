int solve(vector<int>& nums) {
    int top = *max_element(nums.begin(), nums.end());
    vector<int> cnt(top + 1, 0);
    for (int x : nums) cnt[x]++;
    for (int v = top; v >= 0; v--) if (cnt[v] == 1) return v;
    return -1;
}
