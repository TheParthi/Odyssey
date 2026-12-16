class Solution {
    public int[] solve(int n, int[] manager) {
        int[] count = new int[n];
        for (int v = 2; v <= n; v++) {
            int boss = manager[v - 2];
            while (boss != 0) {
                count[boss - 1]++;
                boss = boss == 1 ? 0 : manager[boss - 2];
            }
        }
        return count;
    }
}
