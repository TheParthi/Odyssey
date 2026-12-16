vector<vector<int>> solve(vector<int>& nums) {
    set<vector<int>> seen;
    vector<vector<int>> out;
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = j + 1; k < n; k++)
                if ((long long)nums[i] + nums[j] + nums[k] == 0) {
                    vector<int> tri = {nums[i], nums[j], nums[k]};
                    sort(tri.begin(), tri.end());
                    if (seen.insert(tri).second) out.push_back(tri);
                }
    return out;
}
