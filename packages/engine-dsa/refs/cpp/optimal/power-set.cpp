static void powerSetGo(const vector<int>& nums, int i, vector<int>& picked, vector<vector<int>>& out) {
    if (i == (int)nums.size()) { out.push_back(picked); return; }
    powerSetGo(nums, i + 1, picked, out);
    picked.push_back(nums[i]);
    powerSetGo(nums, i + 1, picked, out);
    picked.pop_back();
}

vector<vector<int>> solve(vector<int>& nums) {
    vector<vector<int>> out;
    vector<int> picked;
    powerSetGo(nums, 0, picked, out);
    return out;
}
