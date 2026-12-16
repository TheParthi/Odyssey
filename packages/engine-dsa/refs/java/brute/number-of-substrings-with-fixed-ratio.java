import java.util.*;

class Solution {
    public int solve(String s, int num1, int num2) {
        int count = 0;
        int n = s.length();
        for (int i = 0; i < n; i++) {
            long zeros = 0;
            long ones = 0;
            for (int j = i; j < n; j++) {
                if (s.charAt(j) == '0') {
                    zeros++;
                } else {
                    ones++;
                }
                if (zeros * num2 == ones * num1) {
                    count++;
                }
            }
        }
        return count;
    }
}
