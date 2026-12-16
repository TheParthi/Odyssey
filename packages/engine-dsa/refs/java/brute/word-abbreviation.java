import java.util.*;

class Solution {
    static String shorten(String w, int p) {
        String s = w.substring(0, p) + (w.length() - p - 1) + w.charAt(w.length() - 1);
        return s.length() < w.length() ? s : w;
    }
    public String[] solve(String[] words) {
        int n = words.length;
        int[] pre = new int[n];
        String[] abbr = new String[n];
        for (int i = 0; i < n; i++) { pre[i] = 1; abbr[i] = shorten(words[i], 1); }
        for (int i = 0; i < n; i++) {
            while (true) {
                List<Integer> same = new ArrayList<>();
                for (int j = i + 1; j < n; j++) if (abbr[j].equals(abbr[i])) same.add(j);
                if (same.isEmpty()) break;
                same.add(i);
                for (int k : same) { pre[k]++; abbr[k] = shorten(words[k], pre[k]); }
            }
        }
        return abbr;
    }
}
