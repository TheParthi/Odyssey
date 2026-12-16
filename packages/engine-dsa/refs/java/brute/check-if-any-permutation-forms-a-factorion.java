import java.util.*;

class Solution {
    private static final int[] FACT = { 1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880 };
    private int[] digits;
    private boolean[] used;
    private boolean found;

    public boolean solve(int n) {
        String s = Integer.toString(n);
        digits = new int[s.length()];
        for (int i = 0; i < s.length(); i++) digits[i] = s.charAt(i) - '0';
        used = new boolean[digits.length];
        found = false;
        build(0, 0, 0);
        return found;
    }

    private void build(long value, int size, long sum) {
        if (size == digits.length) {
            if (sum == value) found = true;
            return;
        }
        for (int i = 0; i < digits.length; i++) {
            if (used[i] || (size == 0 && digits[i] == 0)) continue;
            used[i] = true;
            build(value * 10 + digits[i], size + 1, sum + FACT[digits[i]]);
            used[i] = false;
        }
    }
}
