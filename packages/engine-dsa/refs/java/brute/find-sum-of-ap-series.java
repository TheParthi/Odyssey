class Solution {
    public int solve(int n, int a, int d) {
        int sum = 0;
        int term = a;
        for (int k = 1; k <= n; k++) {
            sum += term;
            term += d;
        }
        return sum;
    }
}
