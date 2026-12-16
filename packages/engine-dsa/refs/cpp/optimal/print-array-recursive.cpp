static void parGo(vector<int>& nums, int i, string& out) {
    if (i == (int)nums.size()) return;
    if (i > 0) out += ' ';
    out += to_string(nums[i]);
    parGo(nums, i + 1, out);
}
string solve(vector<int>& nums) { string out; parGo(nums, 0, out); return out; }
