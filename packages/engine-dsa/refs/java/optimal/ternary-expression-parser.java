import java.util.*;

class Solution {
    public String solve(String expression) {
        char[] st = new char[expression.length()];
        int sp = 0;
        for (int i = expression.length() - 1; i >= 0; i--) {
            char c = expression.charAt(i);
            if (sp > 0 && st[sp - 1] == '?') {
                sp--;
                char yes = st[--sp];
                sp--;
                char no = st[--sp];
                st[sp++] = c == 'T' ? yes : no;
            } else st[sp++] = c;
        }
        return String.valueOf(st[0]);
    }
}
