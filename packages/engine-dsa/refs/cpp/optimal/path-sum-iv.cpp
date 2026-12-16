static void walkPath(int key, int sum, unordered_map<int, int>& value, int& total) {
    if (!value.count(key)) return;
    int here = sum + value[key];
    int left = (key / 10 + 1) * 10 + 2 * (key % 10) - 1;
    int right = left + 1;
    if (!value.count(left) && !value.count(right)) { total += here; return; }
    walkPath(left, here, value, total);
    walkPath(right, here, value, total);
}

int solve(vector<int>& nums) {
    unordered_map<int, int> value;
    for (int code : nums) value[code / 10] = code % 10;
    int total = 0;
    walkPath(nums[0] / 10, 0, value, total);
    return total;
}
