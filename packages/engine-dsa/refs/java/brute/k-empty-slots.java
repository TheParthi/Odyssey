class Solution {
    public int solve(int[] flowers, int k) {
        int n = flowers.length;
        boolean[] on = new boolean[n + 2];
        for (int day = 1; day <= n; day++) {
            int x = flowers[day - 1];
            on[x] = true;
            for (long yl : new long[] { (long) x - k - 1, (long) x + k + 1 }) {
                if (yl < 1 || yl > n) continue;
                int y = (int) yl;
                if (!on[y]) continue;
                boolean clear = true;
                for (int j = Math.min(x, y) + 1; j < Math.max(x, y); j++) {
                    if (on[j]) clear = false;
                }
                if (clear) return day;
            }
        }
        return -1;
    }
}
