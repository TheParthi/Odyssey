import java.util.*;

class Solution {
    public String solve(String s, int k) {
        long pos = 0;
        int run = 0;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == ' ') {
                if (pos == k) return " ";
                pos++;
                run = 0;
                continue;
            }
            run++;
            for (int r = 0; r < run; r++) {
                if (pos == k) return String.valueOf(ch);
                pos++;
            }
        }
        return "";
    }
}
