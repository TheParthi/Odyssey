class Solution {
    public int solve(int[] books) {
        int n = books.length, sp = 0;
        long[] dp = new long[n];
        int[] st = new int[n];
        long best = 0;
        for (int i = 0; i < n; i++) {
            while (sp > 0 && (long) books[st[sp - 1]] - st[sp - 1] >= (long) books[i] - i) sp--;
            int p = sp > 0 ? st[sp - 1] : -1;
            long cnt = p == -1 ? Math.min(books[i], i + 1) : i - p;
            dp[i] = (2L * books[i] - cnt + 1) * cnt / 2;
            if (p != -1) dp[i] += dp[p];
            st[sp++] = i;
            best = Math.max(best, dp[i]);
        }
        return (int) best;
    }
}
