import java.util.*;

class Solution {
    public boolean solve(String s) {
        int lo = 0, hi = 0;
        for (char ch : s.toCharArray()) {
            if (ch == '(') { lo++; hi++; }
            else if (ch == ')') { lo--; hi--; }
            else { lo--; hi++; }
            if (hi < 0) return false;
            if (lo < 0) lo = 0;
        }
        return lo == 0;
    }
}