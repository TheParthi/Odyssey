vector<vector<int>> solve(vector<int>& nums, int target) {
    set<vector<int>> seen;
    vector<vector<int>> out;
    int n = nums.size();
    for (int a = 0; a < n; a++)
        for (int b = a + 1; b < n; b++)
            for (int c = b + 1; c < n; c++)
                for (int d = c + 1; d < n; d++)
                    if ((long long)nums[a] + nums[b] + nums[c] + nums[d] == target) {
                        vector<int> quad{nums[a], nums[b], nums[c], nums[d]};
                        sort(quad.begin(), quad.end());
                        if (seen.insert(quad).second) out.push_back(quad);
                    }
    return out;
}
