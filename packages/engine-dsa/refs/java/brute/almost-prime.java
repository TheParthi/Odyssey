class Solution {
    public int solve(int n) {
        int total = 0;
        for (int k = 2; k <= n; k++) {
            int m = k;
            int distinct = 0;
            for (int d = 2; d * d <= m; d++) {
                if (m % d == 0) {
                    distinct++;
                    while (m % d == 0) m /= d;
                }
            }
            if (m > 1) distinct++;
            if (distinct == 2) total++;
        }
        return total;
    }
}
