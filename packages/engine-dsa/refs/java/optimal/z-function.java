import java.util.*;

class Solution {
    public int[] solve(String text, String pattern) {
        String s = pattern + "$" + text;
        int m = pattern.length(), len = s.length();
        int[] z = new int[len];
        List<Integer> res = new ArrayList<>();
        int l = 0, r = 0;
        for (int i = 1; i < len; i++) {
            if (i < r) z[i] = Math.min(r - i, z[i - l]);
            while (i + z[i] < len && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > r) {
                l = i;
                r = i + z[i];
            }
            if (z[i] == m) res.add(i - m - 1);
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
