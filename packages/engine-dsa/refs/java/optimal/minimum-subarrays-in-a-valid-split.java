class Solution {
    private int gcd(int a, int b) { while (b != 0) { int r = a % b; a = b; b = r; } return a; }

    public int solve(int[] nums) {
        int n = nums.length, INF = n + 1;
        int[] f = new int[n + 1];
        java.util.Arrays.fill(f, INF);
        f[n] = 0;
        for (int s = n - 1; s >= 0; s--)
            for (int e = s; e < n; e++)
                if (gcd(nums[s], nums[e]) > 1) f[s] = Math.min(f[s], 1 + f[e + 1]);
        return f[0] >= INF ? -1 : f[0];
    }
}
