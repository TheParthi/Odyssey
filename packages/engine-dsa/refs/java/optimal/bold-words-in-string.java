import java.util.*;

class Solution {
    public String solve(String[] words, String s) {
        List<Map<Character, Integer>> kids = new ArrayList<>();
        List<Boolean> isEnd = new ArrayList<>();
        kids.add(new HashMap<>()); isEnd.add(false);
        for (String w : words) {
            int node = 0;
            for (char c : w.toCharArray()) {
                Integer nx = kids.get(node).get(c);
                if (nx == null) { nx = kids.size(); kids.get(node).put(c, nx); kids.add(new HashMap<>()); isEnd.add(false); }
                node = nx;
            }
            isEnd.set(node, true);
        }
        int n = s.length(), reach = 0;
        boolean[] bold = new boolean[n];
        for (int i = 0; i < n; i++) {
            int node = 0;
            for (int j = i; j < n; j++) {
                Integer nx = kids.get(node).get(s.charAt(j));
                if (nx == null) break;
                node = nx;
                if (isEnd.get(node) && j + 1 > reach) reach = j + 1;
            }
            if (i < reach) bold[i] = true;
        }
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (bold[i] && (i == 0 || !bold[i - 1])) out.append("<b>");
            out.append(s.charAt(i));
            if (bold[i] && (i == n - 1 || !bold[i + 1])) out.append("</b>");
        }
        return out.toString();
    }
}
