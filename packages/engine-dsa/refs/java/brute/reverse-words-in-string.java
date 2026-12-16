import java.util.*;

class Solution {
    public String solve(String s) {
        List<String> words = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        String t = s + " ";
        for (int i = 0; i < t.length(); i++) {
            char ch = t.charAt(i);
            if (ch != ' ') cur.append(ch);
            else if (cur.length() > 0) {
                words.add(cur.toString());
                cur.setLength(0);
            }
        }
        StringBuilder out = new StringBuilder();
        for (int k = words.size() - 1; k >= 0; k--) {
            if (out.length() > 0) out.append(' ');
            out.append(words.get(k));
        }
        return out.toString();
    }
}
