import java.util.*;

class Solution {
    public int solve(String s) {
        List<String> parts = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= '0' && ch <= '9') {
                cur.append(ch);
            } else if (cur.length() > 0) {
                parts.add(cur.toString());
                cur.setLength(0);
            }
        }
        if (cur.length() > 0) parts.add(cur.toString());
        long total = 0;
        for (String p : parts) total += Long.parseLong(p);
        return (int) total;
    }
}
