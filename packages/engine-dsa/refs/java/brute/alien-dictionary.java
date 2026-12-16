import java.util.*;

class Solution {
    public String solve(String[] words, int k) {
        List<char[]> rules = new ArrayList<>();
        for (int i = 0; i < words.length; i++) {
            for (int j = i + 1; j < words.length; j++) {
                String s = words[i], t = words[j];
                int p = 0;
                while (p < s.length() && p < t.length() && s.charAt(p) == t.charAt(p)) p++;
                if (p < s.length() && p < t.length()) rules.add(new char[] { s.charAt(p), t.charAt(p) });
                else if (s.length() > t.length()) return "";
            }
        }
        Set<Character> placed = new HashSet<>();
        StringBuilder order = new StringBuilder();
        while (order.length() < k) {
            char pick = 0;
            for (int c = 0; c < k && pick == 0; c++) {
                char ch = (char) ('a' + c);
                if (placed.contains(ch)) continue;
                boolean ok = true;
                for (char[] r : rules) if (r[1] == ch && !placed.contains(r[0])) { ok = false; break; }
                if (ok) pick = ch;
            }
            if (pick == 0) return "";
            placed.add(pick);
            order.append(pick);
        }
        return order.toString();
    }
}
