class Solution {
    static final long MOD = 1000000007L;
    int[] a;
    long pick(int i, long sum) {
        if (i == a.length) return sum % 2 == 1 ? 1 : 0;
        return (pick(i + 1, sum) + pick(i + 1, sum + a[i])) % MOD;
    }
    public int solve(int[] nums) { a = nums; return (int) pick(0, 0); }
}
