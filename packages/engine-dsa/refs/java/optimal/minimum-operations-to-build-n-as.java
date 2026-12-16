class Solution {
    public int solve(int n) {
        int left = n, ops = 0;
        for (int d = 2; left > 1; d++) {
            while (left % d == 0) { ops += d; left /= d; }
        }
        return ops;
    }
}
