class Solution {
    public boolean solve(int n) {
        int sum = 0;
        for (int d = 1; d < n; d++) {
            if (n % d == 0) sum += d;
        }
        return sum > n;
    }
}
