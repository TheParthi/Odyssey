class Solution {
    public int solve(int n) {
        long total = (long) n * (n + 1) / 2;
        if (total % 2 != 0) return 0;
        return (int) ways(n - 1, total / 2);
    }

    private long ways(int i, long rem) {
        if (rem == 0) return 1;
        if (i == 0 || rem < 0) return 0;
        return (ways(i - 1, rem - i) + ways(i - 1, rem)) % 1000000007L;
    }
}
