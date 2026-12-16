class Solution {
    private int nxt(int x, int bit) { return (x + 1) % 2 == bit ? x + 1 : x + 2; }

    public int solve(int[] nums1, int[] nums2) {
        int m = nums1.length, n = nums2.length;
        int[][] f = new int[m + 1][n + 1];
        for (int i = 0; i <= m; i++)
            for (int j = 0; j <= n; j++) {
                if (i == 0 && j == 0) continue;
                if (j == 0) f[i][j] = nxt(f[i - 1][j], nums1[i - 1]);
                else if (i == 0) f[i][j] = nxt(f[i][j - 1], nums2[j - 1]);
                else f[i][j] = Math.min(nxt(f[i - 1][j], nums1[i - 1]), nxt(f[i][j - 1], nums2[j - 1]));
            }
        return f[m][n];
    }
}
