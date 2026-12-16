class Solution {
    public int solve(String s, int k) {
        long MOD = 1000000007L, count = 1;
        int windows = s.length() - k + 1;
        for (int w = 0; w < windows; w++) count = count * 2 % MOD;
        return (int) count;
    }
}
