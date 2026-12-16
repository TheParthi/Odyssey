class Solution {
    public String solve(int P, int R, int Y) {
        long cents = 0;
        for (int year = 1; year <= Y; year++) cents += (long) P * R;
        long whole = cents / 100;
        long rest = cents % 100;
        return whole + "." + (rest < 10 ? "0" : "") + rest;
    }
}
