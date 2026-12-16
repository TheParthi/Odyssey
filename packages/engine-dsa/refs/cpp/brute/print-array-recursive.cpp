string grow(const vector<int>& nums, size_t i, const string& text) {
    if (i == nums.size()) return text;
    string next = i == 0 ? to_string(nums[0]) : text + " " + to_string(nums[i]);
    return grow(nums, i + 1, next);
}

string solve(vector<int>& nums) {
    return grow(nums, 0, "");
}
