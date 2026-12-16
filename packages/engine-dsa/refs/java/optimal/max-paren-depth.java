import java.util.*;

class Solution {
    public int solve(String s) {
        int depth = 0, best = 0;
        for (char ch : s.toCharArray()) {
            if (ch == '(') best = Math.max(best, ++depth);
            else if (ch == ')') depth--;
        }
        return best;
    }
}
