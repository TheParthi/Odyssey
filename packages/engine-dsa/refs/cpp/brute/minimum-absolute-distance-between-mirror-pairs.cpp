static int revDigits(int x) {
    int r = 0;
    while (x > 0) {
        r = r * 10 + x % 10;
        x /= 10;
    }
    return r;
}

int solve(vector<int>& nums) {
    int n = nums.size(), best = -1;
    for (int i = 0; i < n; i++) {
        int target = revDigits(nums[i]);
        for (int j = i + 1; j < n; j++) {
            if (nums[j] == target) {
                if (best == -1 || j - i < best) best = j - i;
                break;
            }
        }
    }
    return best;
}
