int solve(vector<int>& nums, int target) {
    vector<int> hits;
    for (int i = 0; i < (int)nums.size(); i++) if (nums[i] == target) hits.push_back(i);
    return hits.empty() ? -1 : hits[0];
}
