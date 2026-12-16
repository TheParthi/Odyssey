import java.util.*;

class Solution {
    public int solve(String low, String high) {
        char[] flip = new char[128];
        flip['0'] = '0'; flip['1'] = '1'; flip['6'] = '9'; flip['8'] = '8'; flip['9'] = '6';
        int count = 0;
        long hi = Long.parseLong(high);
        for (long x = Long.parseLong(low); x <= hi; x++) {
            String s = Long.toString(x);
            boolean ok = true;
            for (int j = 0; j < s.length() - j; j++) {
                if (flip[s.charAt(j)] != s.charAt(s.length() - 1 - j)) { ok = false; break; }
            }
            if (ok) count++;
        }
        return count;
    }
}
