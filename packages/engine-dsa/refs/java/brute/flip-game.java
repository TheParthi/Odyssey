import java.util.*;

class Solution {
    public String[] solve(String s) {
        List<String> res = new ArrayList<>();
        for (int i = 0; i + 1 < s.length(); i++) {
            StringBuilder cand = new StringBuilder();
            int diff = 0;
            for (int j = 0; j < s.length(); j++) {
                char ch = (j == i || j == i + 1) ? '-' : s.charAt(j);
                if (ch != s.charAt(j)) diff++;
                cand.append(ch);
            }
            if (diff == 2) res.add(cand.toString());
        }
        return res.toArray(new String[0]);
    }
}
