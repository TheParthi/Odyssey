import java.util.*;

class Solution {
    public String solve(String n) {
        long value = Long.parseLong(n);
        for (long base = 2; base < value; base++) {
            long rest = value;
            while (rest > 0 && rest % base == 1) rest /= base;
            if (rest == 0) return Long.toString(base);
        }
        return "";
    }
}
