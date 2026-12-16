import java.util.*;

class Solution {
    public int solve(int n) {
        char[] digits = Integer.toString(n).toCharArray();
        for (int i = 0; i < digits.length; i++) {
            if (digits[i] == '0') digits[i] = '1';
        }
        return Integer.parseInt(new String(digits));
    }
}
