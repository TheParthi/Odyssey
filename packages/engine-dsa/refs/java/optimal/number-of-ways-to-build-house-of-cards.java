class Solution {
    public int solve(int n) {
        long[] ways = new long[n + 1];
        ways[0] = 1;
        for (int k = 1; 3 * k - 1 <= n; k++) {
            int cards = 3 * k - 1;
            for (int s = n; s >= cards; s--) ways[s] += ways[s - cards];
        }
        return (int) ways[n];
    }
}
