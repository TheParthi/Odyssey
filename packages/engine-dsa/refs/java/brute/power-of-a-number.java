class Solution {
    private int base;

    private int power(int e) {
        if (e == 0) return 1;
        int rest = power(e - 1);
        return base * rest;
    }

    public int solve(int base, int exponent) {
        this.base = base;
        return power(exponent);
    }
}
