import java.util.*;

class Solution {
    public String solve(String expression) {
        long top = 0, bottom = 1;
        int i = 0;
        while (i < expression.length()) {
            int start = i;
            if (expression.charAt(i) == '+' || expression.charAt(i) == '-') i++;
            while (i < expression.length() && Character.isDigit(expression.charAt(i))) i++;
            int slash = i;
            i++;
            while (i < expression.length() && Character.isDigit(expression.charAt(i))) i++;
            long a = Long.parseLong(expression.substring(start, slash));
            long b = Long.parseLong(expression.substring(slash + 1, i));
            top = top * b + a * bottom;
            bottom = bottom * b;
        }
        long x = Math.abs(top), y = bottom;
        while (y != 0) {
            long r = x % y;
            x = y;
            y = r;
        }
        return (top / x) + "/" + (bottom / x);
    }
}
