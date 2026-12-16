vector<int> solve(vector<int>& nums, int x) {
    int floor = -1, ceil = -1, lo = 0, hi = (int)nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == x) return {x, x};
        if (nums[mid] < x) { floor = nums[mid]; lo = mid + 1; }
        else { ceil = nums[mid]; hi = mid - 1; }
    }
    return {floor, ceil};
}
