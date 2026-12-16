int solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    long long sum = 0;
    int left = 0, best = -1;
    for (int right = 0; right < (int)nums.size(); right++) {
        int x = nums[right];
        if (++count[x] == 1) sum += x;
        while (sum >= k) {
            if (best == -1 || right - left + 1 < best) best = right - left + 1;
            int y = nums[left];
            if (--count[y] == 0) { count.erase(y); sum -= y; }
            left++;
        }
    }
    return best;
}
