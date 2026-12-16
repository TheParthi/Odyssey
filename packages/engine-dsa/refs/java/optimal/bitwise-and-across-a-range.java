class Solution {
    public int solve(int left, int right) {
        int a = left, b = right, shift = 0;
        while (a != b) { a >>= 1; b >>= 1; shift++; }
        return a << shift;
    }
}
