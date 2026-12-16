int solve(vector<int>& nums) {
    int smallest = -1;
    for (size_t i = 0; i < nums.size(); i++) {
        bool isMin = true;
        for (size_t j = 0; j < nums.size(); j++) {
            if (nums[j] < nums[i]) isMin = false;
        }
        if (isMin) smallest = nums[i];
    }
    int sum = 0;
    int m = smallest;
    while (m > 0) {
        sum = sum + (m % 10);
        m = m / 10;
    }
    return sum % 2 == 0 ? 1 : 0;
}
