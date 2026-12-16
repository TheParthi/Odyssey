class Solution {
    public int solve(int n, int a, int d) {
        long last = a + (long) (n - 1) * d;
        return (int) (n * (a + last) / 2);
    }
}
