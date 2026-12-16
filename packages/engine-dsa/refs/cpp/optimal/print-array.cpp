string solve(vector<int>& nums) {
    string s;
    for (size_t i = 0; i < nums.size(); i++) { if (i) s += ' '; s += to_string(nums[i]); }
    return s;
}
