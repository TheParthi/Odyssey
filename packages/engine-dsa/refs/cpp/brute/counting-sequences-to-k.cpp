static int seqCount(vector<int>& nums, long long k, size_t i, __int128 top, __int128 bottom) {
    if (i == nums.size()) return top == (__int128)k * bottom ? 1 : 0;
    long long x = nums[i];
    return seqCount(nums, k, i + 1, top * x, bottom) + seqCount(nums, k, i + 1, top, bottom * x) +
           seqCount(nums, k, i + 1, top, bottom);
}

int solve(vector<int>& nums, long long k) {
    return seqCount(nums, k, 0, 1, 1);
}
