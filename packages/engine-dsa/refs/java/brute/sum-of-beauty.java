import java.util.*;

class Solution {
    public int solve(String s) {
        int total = 0, n = s.length();
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++) {
                int[] freq = new int[26];
                for (int k = i; k <= j; k++) freq[s.charAt(k) - 97]++;
                int hi = 0, lo = Integer.MAX_VALUE;
                for (int f : freq)
                    if (f > 0) {
                        hi = Math.max(hi, f);
                        lo = Math.min(lo, f);
                    }
                total += hi - lo;
            }
        return total;
    }
}
