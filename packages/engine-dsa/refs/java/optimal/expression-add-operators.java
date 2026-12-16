import java.util.*;

class Solution {
    private final List<String> out = new ArrayList<>();
    private String num;
    private long target;

    public String[] solve(String num, int target) {
        this.num = num;
        this.target = target;
        go(0, "", 0, 0);
        Collections.sort(out);
        return out.toArray(new String[0]);
    }

    private void go(int i, String expr, long value, long last) {
        if (i == num.length()) {
            if (value == target) out.add(expr);
            return;
        }
        for (int j = i; j < num.length(); j++) {
            if (j > i && num.charAt(i) == '0') break;
            String part = num.substring(i, j + 1);
            long x = Long.parseLong(part);
            if (i == 0) {
                go(j + 1, part, x, x);
            } else {
                go(j + 1, expr + "+" + part, value + x, x);
                go(j + 1, expr + "-" + part, value - x, -x);
                go(j + 1, expr + "*" + part, value - last + last * x, last * x);
            }
        }
    }
}
