import java.util.*;

class Solution {
    public int solve(int n) {
        char[] digits = String.valueOf(n).toCharArray();
        Arrays.sort(digits);
        return digits[digits.length - 1] - '0';
    }
}
