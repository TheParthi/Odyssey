class Solution {
    private boolean isPrime(int x) {
        for (int d = 2; d * d <= x; d++) {
            if (x % d == 0) return false;
        }
        return true;
    }

    public boolean solve(int n) {
        for (int a = 2; a <= n / 2; a++) {
            if (!isPrime(a)) continue;
            if (isPrime(n - a)) return true;
        }
        return false;
    }
}
