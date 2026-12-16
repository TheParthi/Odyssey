import java.util.*;

class Solution {
    public String solve(String N) {
        String t = N.trim();
        double value = t.isEmpty() ? 0.0 : Double.parseDouble(t);
        long tenThousandths = (long) Math.floor(value * 10000 + 0.5);
        long cents = Math.floorDiv(tenThousandths + 50, 100);
        long units = Math.floorDiv(cents, 100);
        long rest = cents % 100;
        String r = Long.toString(rest);
        if (r.length() < 2) r = "0" + r;
        String printed = units + "." + r;
        return printed;
    }
}
