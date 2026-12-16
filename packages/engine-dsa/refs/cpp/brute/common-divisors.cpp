int solve(vector<int>& nums) {
    int best = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        for (size_t j = i + 1; j < nums.size(); j++) {
            int a = nums[i], b = nums[j];
            while (b != 0) {
                int t = a % b;
                a = b;
                b = t;
            }
            if (a > best) best = a;
        }
    }
    return best;
}
