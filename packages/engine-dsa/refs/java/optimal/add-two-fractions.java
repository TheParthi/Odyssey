class Solution {
    public String solve(int a, int b, int c, int d) {
        int num = a * d + c * b, den = b * d;
        int x = num, y = den;
        while (y > 0) { int r = x % y; x = y; y = r; }
        return (num / x) + "/" + (den / x);
    }
}
