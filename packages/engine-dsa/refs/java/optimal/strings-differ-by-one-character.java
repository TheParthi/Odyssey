import java.util.*;

class Solution {
    public boolean solve(String[] dict) {
        final long MOD = (1L << 61) - 1;
        int m = dict[0].length();
        long[] hashes = new long[dict.length];
        for (int k = 0; k < dict.length; k++) {
            long h = 0;
            for (int j = 0; j < m; j++) h = mulmod(h, 27, MOD) + (dict[k].charAt(j) - 96);
            hashes[k] = h % MOD;
        }
        long pow = 1;
        for (int j = m - 1; j >= 0; j--) {
            Set<Long> seen = new HashSet<>();
            for (int k = 0; k < dict.length; k++) {
                long masked = Math.floorMod(hashes[k] - mulmod(dict[k].charAt(j) - 96, pow, MOD), MOD);
                if (!seen.add(masked)) return true;
            }
            pow = mulmod(pow, 27, MOD);
        }
        return false;
    }

    static long mulmod(long a, long b, long mod) {
        return java.math.BigInteger.valueOf(a).multiply(java.math.BigInteger.valueOf(b)).mod(java.math.BigInteger.valueOf(mod)).longValue();
    }
}
