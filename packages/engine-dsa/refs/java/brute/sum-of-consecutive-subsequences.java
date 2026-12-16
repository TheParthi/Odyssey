class Solution {
    static final long MOD = 1000000007L;
    int[] a; long total = 0;
    void extend(int j, int dir, long sum) {
        total = (total + sum) % MOD;
        for (int t = j + 1; t < a.length; t++) {
            int step = a[t] - a[j];
            if ((dir != 0 && step == dir) || (dir == 0 && (step == 1 || step == -1))) extend(t, step, sum + a[t]);
        }
    }
    public int solve(int[] nums) {
        a = nums;
        for (int s = 0; s < nums.length; s++) extend(s, 0, nums[s]);
        return (int) (((total % MOD) + MOD) % MOD);
    }
}
