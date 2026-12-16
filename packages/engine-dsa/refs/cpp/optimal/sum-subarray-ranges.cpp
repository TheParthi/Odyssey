static long long sumOf(const vector<int>& nums, bool isMax) {
    auto beats = [&](int a, int b) { return isMax ? a > b : a < b; };
    int n = nums.size();
    vector<int> left(n), stack;
    for (int i = 0; i < n; i++) {
        while (!stack.empty() && beats(nums[i], nums[stack.back()])) stack.pop_back();
        left[i] = stack.empty() ? i + 1 : i - stack.back();
        stack.push_back(i);
    }
    stack.clear();
    long long sum = 0;
    for (int i = n - 1; i >= 0; i--) {
        while (!stack.empty() && !beats(nums[stack.back()], nums[i])) stack.pop_back();
        int right = stack.empty() ? n - i : stack.back() - i;
        sum += (long long)nums[i] * left[i] * right;
        stack.push_back(i);
    }
    return sum;
}

int solve(vector<int>& nums) {
    return (int)(sumOf(nums, true) - sumOf(nums, false));
}
