import java.util.*;

class Solution {
    public String solve(String s) {
        TreeSet<Character> distinct = new TreeSet<>();
        for (int i = 0; i < s.length(); i++) distinct.add(s.charAt(i));
        List<Character> need = new ArrayList<>(distinct);
        int start = 0;
        StringBuilder out = new StringBuilder();
        while (!need.isEmpty()) {
            for (int idx = 0; idx < need.size(); idx++) {
                char c = need.get(idx);
                int at = s.indexOf(c, start);
                if (at == -1) continue;
                String rest = s.substring(at);
                boolean all = true;
                for (char x : need) {
                    if (rest.indexOf(x) < 0) { all = false; break; }
                }
                if (all) {
                    out.append(c);
                    need.remove(idx);
                    start = at + 1;
                    break;
                }
            }
        }
        return out.toString();
    }
}
