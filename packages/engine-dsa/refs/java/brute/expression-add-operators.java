import java.util.*;

class Solution {
    private static final String[] OPS = { "", "+", "-", "*" };

    private long value(String expr) {
        long total = 0, product = 1, number = 0;
        int sign = 1;
        for (int i = 0; i <= expr.length(); i++) {
            char ch = i < expr.length() ? expr.charAt(i) : '+';
            if (Character.isDigit(ch)) {
                number = number * 10 + (ch - '0');
                continue;
            }
            product *= number;
            number = 0;
            if (ch == '*') continue;
            total += sign * product;
            product = 1;
            sign = ch == '-' ? -1 : 1;
        }
        return total;
    }

    public String[] solve(String num, int target) {
        List<String> out = new ArrayList<>();
        int gaps = Math.max(num.length() - 1, 0);
        long limit = 1L << (2 * gaps);
        for (long code = 0; code < limit; code++) {
            StringBuilder sb = new StringBuilder();
            for (int g = 0; g < num.length(); g++) {
                if (g > 0) sb.append(OPS[(int) ((code >> (2 * (g - 1))) & 3)]);
                sb.append(num.charAt(g));
            }
            String expr = sb.toString();
            boolean bad = false;
            for (String p : expr.split("[+\\-*]", -1)) if (p.length() > 1 && p.charAt(0) == '0') bad = true;
            if (bad) continue;
            if (value(expr) == target) out.add(expr);
        }
        Collections.sort(out);
        return out.toArray(new String[0]);
    }
}
