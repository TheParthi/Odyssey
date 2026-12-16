vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<vector<int>> wrongs(2);
    for (int i = 0; i < n; i++) wrongs[abs(nums[i] % 2) == i % 2 ? 1 : 0].push_back(i);
    int ops = min(wrongs[0].size(), wrongs[1].size());
    int range = INT_MAX;
    for (auto& wrong : wrongs) {
        if ((int)wrong.size() != ops) continue;
        for (int mask = 0; mask < (1 << wrong.size()); mask++) {
            vector<int> b = nums;
            for (size_t k = 0; k < wrong.size(); k++) b[wrong[k]] += ((mask >> k) & 1) ? 1 : -1;
            range = min(range, *max_element(b.begin(), b.end()) - *min_element(b.begin(), b.end()));
        }
    }
    return {ops, range};
}
