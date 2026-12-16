static void cntPick(const vector<int>& nums, int i, long long last, int len, int& bestLen, long long& count) {
    if (i == (int)nums.size()) {
        if (len > bestLen) {
            bestLen = len;
            count = 0;
        }
        if (len == bestLen) count++;
        return;
    }
    if (nums[i] > last) cntPick(nums, i + 1, nums[i], len + 1, bestLen, count);
    cntPick(nums, i + 1, last, len, bestLen, count);
}

int solve(vector<int>& nums) {
    int bestLen = 0;
    long long count = 0;
    cntPick(nums, 0, LLONG_MIN, 0, bestLen, count);
    return (int)count;
}
