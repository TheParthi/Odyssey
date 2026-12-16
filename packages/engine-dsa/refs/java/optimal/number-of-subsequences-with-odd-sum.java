class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        long even = 0, odd = 0;
        for (int x : nums) {
            long ne, no;
            if (x % 2 == 0) { ne = (2 * even + 1) % MOD; no = (2 * odd) % MOD; }
            else { ne = (even + odd) % MOD; no = (odd + even + 1) % MOD; }
            even = ne; odd = no;
        }
        return (int) odd;
    }
}
