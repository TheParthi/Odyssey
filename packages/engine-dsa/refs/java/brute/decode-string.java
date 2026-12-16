import java.util.*;

class Solution {
    public String solve(String s) {
        String e = s;
        while (e.indexOf(']') >= 0) {
            int close = e.indexOf(']');
            int open = e.lastIndexOf('[', close);
            int d = open;
            while (d > 0 && Character.isDigit(e.charAt(d - 1))) d--;
            int k = Integer.parseInt(e.substring(d, open));
            String inner = e.substring(open + 1, close);
            e = e.substring(0, d) + inner.repeat(k) + e.substring(close + 1);
        }
        return e;
    }
}
