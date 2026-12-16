vector<int> solve(vector<int>& nums) {
    vector<int> res;
    for (int x : nums) {
        if (find(res.begin(), res.end(), x) != res.end()) continue;
        int count = 0;
        for (int y : nums) if (y == x) count++;
        if (count > (int)nums.size() / 3) res.push_back(x);
    }
    sort(res.begin(), res.end());
    return res;
}
