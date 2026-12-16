class Solution {
    public String solve(int n) {
        int rest = n, count = 0;
        for (int p = 2; p * p <= rest; p++) {
            while (rest % p == 0) { rest /= p; count++; }
        }
        if (rest > 1) count++;
        return count == 2 ? "Jax" : "William";
    }
}
