int solve(vector<int>& nums, int k) {
    int cnt[32] = {0};
    int cur = 0, left = 0;
    long long total = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        cur |= nums[right];
        for (int b = 0; b < 31 && (1 << b) <= nums[right]; b++) if ((nums[right] >> b) & 1) cnt[b]++;
        while (cur > k) {
            for (int b = 0; b < 31 && (1 << b) <= nums[left]; b++) {
                if (((nums[left] >> b) & 1) && --cnt[b] == 0) cur &= ~(1 << b);
            }
            left++;
        }
        total += right - left + 1;
    }
    return (int)total;
}
