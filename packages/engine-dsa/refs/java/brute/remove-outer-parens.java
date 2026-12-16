import java.util.*;

class Solution {
    public String solve(String s) {
        List<String> pieces = new ArrayList<>();
        int start = 0, bal = 0;
        for (int i = 0; i < s.length(); i++) {
            bal += s.charAt(i) == '(' ? 1 : -1;
            if (bal == 0) {
                pieces.add(s.substring(start, i + 1));
                start = i + 1;
            }
        }
        StringBuilder out = new StringBuilder();
        for (String p : pieces) out.append(p, 1, p.length() - 1);
        return out.toString();
    }
}
