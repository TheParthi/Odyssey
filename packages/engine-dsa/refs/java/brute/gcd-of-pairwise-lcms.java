class Solution {
    public int solve(int[] nums) {
        long ans = 0;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                long x = nums[i], y = nums[j];
                while (y > 0) {
                    long t = x % y;
                    x = y;
                    y = t;
                }
                long lcm = (nums[i] / x) * nums[j];
                long g = ans, h = lcm;
                while (h > 0) {
                    long t = g % h;
                    g = h;
                    h = t;
                }
                ans = g;
            }
        }
        return (int) ans;
    }
}
