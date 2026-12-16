import java.util.*;

class Solution {
    public boolean solve(String s) {
        int stars = 0;
        for (char ch : s.toCharArray()) if (ch == '*') stars++;
        long limit = 1;
        for (int i = 0; i < stars; i++) limit *= 3;
        for (long code = 0; code < limit; code++) {
            long c = code;
            int open = 0;
            for (char ch : s.toCharArray()) {
                char x = ch;
                if (ch == '*') {
                    int pick = (int) (c % 3);
                    x = pick == 0 ? ' ' : pick == 1 ? '(' : ')';
                    c /= 3;
                }
                if (x == '(') open++;
                if (x == ')') open--;
                if (open < 0) break;
            }
            if (open == 0) return true;
        }
        return false;
    }
}
