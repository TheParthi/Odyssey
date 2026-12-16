class Solution {
    private int gcd(int a, int b) { while (b != 0) { int r = a % b; a = b; b = r; } return a; }

    public int solve(int[] nums) {
        int pieces = 1, g = 0;
        for (int x : nums) {
            g = gcd(g, x);
            if (g == 1) { pieces++; g = x; }
        }
        return pieces;
    }
}
