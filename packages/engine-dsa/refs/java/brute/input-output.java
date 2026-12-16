import java.util.*;

class Solution {
    public String solve(String line) {
        boolean neg = false;
        int i = 0;
        if (line.charAt(0) == '-') {
            neg = true;
            i = 1;
        }
        long value = 0;
        while (i < line.length()) {
            value = value * 10 + (line.charAt(i) - 48);
            i++;
        }
        if (neg) value = -value;
        String printed = Long.toString(value);
        return printed;
    }
}
