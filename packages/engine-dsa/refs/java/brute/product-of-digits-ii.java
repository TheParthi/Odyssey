class Solution {
    private int product(String s) {
        if (s.length() == 1) return s.charAt(0) - '0';
        int rest = product(s.substring(1));
        return (s.charAt(0) - '0') * rest;
    }

    public int solve(int N) {
        return product(String.valueOf(N));
    }
}
