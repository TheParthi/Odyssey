import java.util.*;

class Solution {
    public int[] solve(String pat, String txt) {
        final int B = 26, M = 101;
        int m = pat.length(), n = txt.length();
        List<Integer> res = new ArrayList<>();
        if (m <= n) {
            int high = 1;
            for (int k = 1; k < m; k++) high = (high * B) % M;
            int hp = 0, hw = 0;
            for (int k = 0; k < m; k++) {
                hp = (hp * B + (pat.charAt(k) - 96)) % M;
                hw = (hw * B + (txt.charAt(k) - 96)) % M;
            }
            for (int i = 0; i + m <= n; i++) {
                if (hw == hp && txt.regionMatches(i, pat, 0, m)) res.add(i);
                if (i + m < n) {
                    hw = ((hw - (txt.charAt(i) - 96) * high % M) % M + M) % M;
                    hw = (hw * B + (txt.charAt(i + m) - 96)) % M;
                }
            }
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
