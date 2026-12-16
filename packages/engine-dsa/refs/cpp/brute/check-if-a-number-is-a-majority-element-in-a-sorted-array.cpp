bool solve(vector<int>& nums, int target) {
    int count = 0;
    for (int v : nums) {
        if (v == target) {
            count++;
        }
    }
    return count * 2 > (int) nums.size();
}
