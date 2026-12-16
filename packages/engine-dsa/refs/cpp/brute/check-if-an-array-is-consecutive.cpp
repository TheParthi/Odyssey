bool solve(vector<int>& nums) {
    int n = nums.size();
    long long lo = nums[0];
    for (int i = 1; i < n; i++) {
        if (nums[i] < lo) {
            lo = nums[i];
        }
    }
    for (long long v = lo; v < lo + n; v++) {
        bool found = false;
        for (int j = 0; j < n; j++) {
            if (nums[j] == v) {
                found = true;
            }
        }
        if (!found) {
            return false;
        }
    }
    return true;
}
