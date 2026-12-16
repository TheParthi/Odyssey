import java.util.*;

class Solution {
    static String abbreviate(String word, int mask) {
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
    static boolean matches(String abbr, String word) {
        int p = 0, q = 0, num = 0;
        while (p < abbr.length()) {
            char ch = abbr.charAt(p);
            if (ch >= '0' && ch <= '9') { num = num * 10 + (ch - '0'); p++; }
            else {
                q += num; num = 0;
                if (q >= word.length() || word.charAt(q) != ch) return false;
                p++; q++;
            }
        }
        return q + num == word.length();
    }
    public String solve(String target, String[] dictionary) {
        int m = target.length();
        String best = "";
        int bestLen = m + 1;
        for (int mask = 0; mask < (1 << m); mask++) {
            String s = abbreviate(target, mask);
            int len = s.replaceAll("[0-9]+", "#").length();
            boolean free = true;
            for (String w : dictionary) if (matches(s, w)) free = false;
            if (free && (len < bestLen || (len == bestLen && s.compareTo(best) < 0))) { best = s; bestLen = len; }
        }
        return best;
    }
}
