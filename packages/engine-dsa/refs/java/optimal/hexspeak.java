import java.util.*;

class Solution {
    public String solve(String num) {
        String map = "OI########ABCDEF";
        long n = Long.parseLong(num);
        StringBuilder out = new StringBuilder();
        while (n > 0) {
            char ch = map.charAt((int) (n % 16));
            if (ch == '#') return "ERROR";
            out.append(ch);
            n /= 16;
        }
        return out.reverse().toString();
    }
}
