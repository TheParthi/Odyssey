class Solution {
    private int count(String s) {
        if (s.isEmpty()) return 0;
        int rest = count(s.substring(1));
        return 1 + rest;
    }

    public int solve(int N) {
        return count(String.valueOf(N));
    }
}
