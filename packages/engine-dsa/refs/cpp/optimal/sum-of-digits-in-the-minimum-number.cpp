int solve(vector<int>& nums) {
    int smallest = nums[0];
    for (size_t i = 1; i < nums.size(); i++) if (nums[i] < smallest) smallest = nums[i];
    int sum = 0;
    for (int m = smallest; m > 0; m /= 10) sum += m % 10;
    return sum % 2 == 0 ? 1 : 0;
}
