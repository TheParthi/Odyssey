class Solution {
    public long solve(int a, int r, int n) {
        long sum = 0;
        long term = a;
        for (int k = 0; k < n; k++) {
            sum += term;
            term *= r;
        }
        return sum;
    }
}
