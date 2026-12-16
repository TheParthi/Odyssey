import java.util.*;

class Solution {
    public int solve(int n) {
        final int MOD = 1000000007;
        long limit = 1;
        for (int i = 0; i < n; i++) limit *= 10;
        long count = 0;
        for (long x = 0; x < limit; x++) {
            StringBuilder sb = new StringBuilder(Long.toString(x));
            while (sb.length() < n) sb.insert(0, '0');
            String s = sb.toString();
            boolean ok = true;
            for (int i = 0; i < s.length() && ok; i++) ok = (i % 2 == 0 ? "02468" : "2357").indexOf(s.charAt(i)) >= 0;
            if (ok) count++;
        }
        return (int) (count % MOD);
    }
}
