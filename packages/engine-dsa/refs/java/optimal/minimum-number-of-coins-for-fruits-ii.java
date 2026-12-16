class Solution {
    public int solve(int[] prices) {
        int n = prices.length, head = 0, tail = 0;
        long[] f = new long[n];
        int[] dq = new int[n];
        for (int i = n - 1; i >= 0; i--) {
            while (head < tail && dq[head] > 2 * i + 2) head++;
            f[i] = 2 * i + 2 >= n ? prices[i] : prices[i] + f[dq[head]];
            while (tail > head && f[dq[tail - 1]] >= f[i]) tail--;
            dq[tail++] = i;
        }
        return (int) f[0];
    }
}
