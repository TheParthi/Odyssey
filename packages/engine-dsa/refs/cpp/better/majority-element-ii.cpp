vector<int> solve(vector<int>& nums) {
    unordered_map<int, int> count;
    vector<int> res;
    int need = nums.size() / 3 + 1;
    for (int x : nums) if (++count[x] == need) res.push_back(x);
    sort(res.begin(), res.end());
    return res;
}
