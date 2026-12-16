import java.util.*;

class Solution {
    private static String abbreviate(String word, int mask) {
        StringBuilder out = new StringBuilder();
        int run = 0;
        for (int i = 0; i < word.length(); i++) {
            if (((mask >> i) & 1) == 1) {
                if (run > 0) out.append(run);
                out.append(word.charAt(i));
                run = 0;
            } else run++;
        }
        if (run > 0) out.append(run);
        return out.toString();
    }

    public String solve(String target, String[] dictionary) {
        int m = target.length();
        List<Integer> diffs = new ArrayList<>();
        for (String w : dictionary)
            if (w.length() == m) {
                int d = 0;
                for (int i = 0; i < m; i++) if (w.charAt(i) != target.charAt(i)) d |= 1 << i;
                diffs.add(d);
            }
        if (diffs.isEmpty()) return String.valueOf(m);
        String best = "";
        int bestLen = m + 1;
        for (int mask = 0; mask < (1 << m); mask++) {
            boolean ok = true;
            for (int d : diffs) if ((mask & d) == 0) { ok = false; break; }
            if (!ok) continue;
            int len = 0;
            for (int i = 0; i < m; i++) if (((mask >> i) & 1) == 1 || i == 0 || ((mask >> (i - 1)) & 1) == 1) len++;
            if (len < bestLen) { best = abbreviate(target, mask); bestLen = len; }
            else if (len == bestLen) { String s = abbreviate(target, mask); if (s.compareTo(best) < 0) best = s; }
        }
        return best;
    }
}
