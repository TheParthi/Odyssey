import java.util.*;

class Solution {
    public String solve(int n) {
        String term = "1";
        for (int k = 2; k <= n; k++) {
            StringBuilder next = new StringBuilder();
            int i = 0;
            while (i < term.length()) {
                char d = term.charAt(i);
                int c = 0;
                while (i < term.length() && term.charAt(i) == d) {
                    c++;
                    i++;
                }
                next.append(c).append(d);
            }
            term = next.toString();
        }
        return term;
    }
}
