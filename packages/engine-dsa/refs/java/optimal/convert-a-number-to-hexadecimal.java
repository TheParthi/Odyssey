import java.util.*;

class Solution {
    public String solve(long num) {
        if (num == 0) return "0";
        String digits = "0123456789abcdef";
        long x = num & 0xFFFFFFFFL;
        StringBuilder out = new StringBuilder();
        while (x != 0) { out.append(digits.charAt((int) (x & 15))); x >>>= 4; }
        return out.reverse().toString();
    }
}
