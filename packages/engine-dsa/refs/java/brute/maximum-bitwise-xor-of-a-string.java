import java.util.*;

class Solution {
    public String solve(String s, String t) {
        int n = s.length();
        int ones = 0;
        for (int i = 0; i < t.length(); i++) {
            if (t.charAt(i) == '1') ones++;
        }
        int sv = Integer.parseInt(s, 2);
        int best = 0;
        for (int mask = 0; mask < (1 << n); mask++) {
            int bits = 0;
            int left = mask;
            while (left > 0) {
                bits += left & 1;
                left >>= 1;
            }
            if (bits == ones) best = Math.max(best, sv ^ mask);
        }
        StringBuilder out = new StringBuilder(Integer.toBinaryString(best));
        while (out.length() < n) out.insert(0, '0');
        return out.toString();
    }
}
