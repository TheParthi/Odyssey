import java.util.*;

class Solution {
    public String solve(String[] words, String s) {
        int n = s.length();
        boolean[] bold = new boolean[n];
        for (int i = 0; i < n; i++)
            for (String w : words)
                if (s.startsWith(w, i))
                    for (int j = i; j < i + w.length(); j++) bold[j] = true;
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (bold[i] && (i == 0 || !bold[i - 1])) out.append("<b>");
            out.append(s.charAt(i));
            if (bold[i] && (i == n - 1 || !bold[i + 1])) out.append("</b>");
        }
        return out.toString();
    }
}
