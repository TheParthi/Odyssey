class Solution {
    public boolean solve(int n) {
        boolean[] prime = new boolean[n + 1];
        java.util.Arrays.fill(prime, true);
        prime[0] = false;
        prime[1] = false;
        for (int p = 2; p * p <= n; p++) {
            if (!prime[p]) continue;
            for (int m = p * p; m <= n; m += p) prime[m] = false;
        }
        for (int a = 2; a <= n / 2; a++) if (prime[a] && prime[n - a]) return true;
        return false;
    }
}
