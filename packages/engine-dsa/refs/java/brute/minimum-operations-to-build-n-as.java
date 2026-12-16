class Solution {
    public int solve(int n) {
        int[] best = new int[n + 1];
        for (int i = 2; i <= n; i++) {
            best[i] = i;
            for (int j = 2; j < i; j++)
                if (i % j == 0) best[i] = Math.min(best[i], best[j] + i / j);
        }
        return best[n];
    }
}
