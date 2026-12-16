class Solution {
    public double solve(double a, double b) {
        double gap = Math.abs(a - b);
        double big = (a + b + gap) / 2;
        return big;
    }
}
