class Solution {
    long count(int k, int left) {
        if (left == 0) return 1;
        if (3 * k - 1 > left) return 0;
        return count(k + 1, left - (3 * k - 1)) + count(k + 1, left);
    }
    public int solve(int n) { return (int) count(1, n); }
}
