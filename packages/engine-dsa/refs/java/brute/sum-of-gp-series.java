class Solution {
    public long solve(int a, int r, int n) {
        long sum = 0;
        for (int k = 0; k < n; k++) {
            long term = a;
            for (int j = 0; j < k; j++) term *= r;
            sum += term;
        }
        return sum;
    }
}
