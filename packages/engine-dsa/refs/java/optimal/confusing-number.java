class Solution {
    public boolean solve(int n) {
        int[] turn = {0, 1, -1, -1, -1, -1, 9, -1, 8, 6};
        long rotated = 0;
        for (int m = n; m > 0; m /= 10) {
            int digit = m % 10;
            if (turn[digit] == -1) return false;
            rotated = rotated * 10 + turn[digit];
        }
        return rotated != n;
    }
}
