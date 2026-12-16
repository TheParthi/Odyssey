import java.util.*;

class Solution {
    public int solve(int n) {
        String s = String.valueOf(n);
        int len = s.length();
        if (len % 2 == 1) return (int) Long.parseLong("1" + "0".repeat((len + 1) / 2) + "1".repeat((len - 1) / 2));
        int half = len / 2;
        int[] ev = new int[len + 1];
        for (int p = 0; p < len; p++) ev[p + 1] = ev[p] + ((s.charAt(p) - '0') % 2 == 0 ? 1 : 0);
        if (ev[len] == half) return n;
        for (int i = len - 1; i >= 0; i--) {
            for (int d = s.charAt(i) - '0' + 1; d <= 9; d++) {
                int e = half - ev[i] - (d % 2 == 0 ? 1 : 0);
                int o = half - (i - ev[i]) - (d % 2 == 1 ? 1 : 0);
                if (e >= 0 && o >= 0) return (int) Long.parseLong(s.substring(0, i) + d + "0".repeat(e) + "1".repeat(o));
            }
        }
        return (int) Long.parseLong("1" + "0".repeat(half + 1) + "1".repeat(half));
    }
}
