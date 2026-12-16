string solve(vector<int>& nums) {
    string text = "";
    for (int i = 0; i < (int)nums.size(); i++) {
        if (i > 0) text = text + " ";
        text = text + to_string(nums[i]);
    }
    return text;
}
