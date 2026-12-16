class Solution {
    public int solve(String s) {
        final long M = 1000000007L;
        int[] cnt = new int[26];
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        int n = s.length();
        long[] fact = new long[n + 1], inv = new long[n + 2], invFact = new long[n + 1];
        fact[0] = 1;
        for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % M;
        inv[1] = 1;
        for (int i = 2; i <= n; i++) inv[i] = (M - (M / i) * inv[(int) (M % i)] % M) % M;
        invFact[0] = 1;
        for (int i = 1; i <= n; i++) invFact[i] = invFact[i - 1] * inv[i] % M;
        int top = 0;
        for (int c : cnt) top = Math.max(top, c);
        long total = 0;
        for (int k = 1; k <= top; k++) {
            long prod = 1;
            for (int c : cnt) if (c >= k) prod = prod * (1 + fact[c] * invFact[k] % M * invFact[c - k] % M) % M;
            total = (total + prod - 1 + M) % M;
        }
        return (int) total;
    }
}
