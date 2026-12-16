import java.util.*;

class Solution {
    public String solve(int n) {
        String term = "1";
        for (int k = 2; k <= n; k++) {
            StringBuilder next = new StringBuilder();
            int count = 1;
            for (int i = 1; i <= term.length(); i++) {
                if (i < term.length() && term.charAt(i) == term.charAt(i - 1)) count++;
                else {
                    next.append(count).append(term.charAt(i - 1));
                    count = 1;
                }
            }
            term = next.toString();
        }
        return term;
    }
}
