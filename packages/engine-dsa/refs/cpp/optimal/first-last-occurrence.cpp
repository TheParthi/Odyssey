vector<int> solve(vector<int>& nums, int target) {
    int first = -1, lo = 0, hi = (int)nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] >= target) {
            if (nums[mid] == target) first = mid;
            hi = mid - 1;
        } else lo = mid + 1;
    }
    if (first == -1) return {-1, -1};
    int last = first;
    lo = first;
    hi = (int)nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) { last = mid; lo = mid + 1; }
        else hi = mid - 1;
    }
    return {first, last};
}
