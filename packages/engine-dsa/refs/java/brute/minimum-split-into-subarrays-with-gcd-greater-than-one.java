class Solution {
    int[] a;
    int gcd(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }
    int best(int start) {
        if (start == a.length) return 0;
        int fewest = a.length + 1, g = 0;
        for (int end = start; end < a.length; end++) {
            g = gcd(g, a[end]);
            if (g > 1) fewest = Math.min(fewest, 1 + best(end + 1));
        }
        return fewest;
    }
    public int solve(int[] nums) { a = nums; return best(0); }
}
