class Solution {
    public boolean solve(int n) {
        int k = 0;
        for (int m = n; m > 0; m /= 10) k++;
        long sum = 0;
        for (int m = n; m > 0; m /= 10) {
            long base = m % 10, p = 1;
            for (int e = k; e > 0; e /= 2) {
                if (e % 2 == 1) p *= base;
                base *= base;
            }
            sum += p;
        }
        return sum == n;
    }
}
