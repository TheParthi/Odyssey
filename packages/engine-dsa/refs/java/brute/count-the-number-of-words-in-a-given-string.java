import java.util.*;

class Solution {
    public int solve(String s) {
        List<String> words = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == ' ') {
                if (cur.length() > 0) words.add(cur.toString());
                cur.setLength(0);
            } else {
                cur.append(s.charAt(i));
            }
        }
        if (cur.length() > 0) words.add(cur.toString());
        return words.size();
    }
}
