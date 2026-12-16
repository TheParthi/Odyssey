class Solution {
    public boolean solve(int n) {
        int sum = 0;
        for (int d = 1; d * d <= n; d++) {
            if (n % d == 0) {
                int pair = n / d;
                if (d < n) sum += d;
                if (pair != d && pair < n) sum += pair;
            }
        }
        return sum > n;
    }
}
