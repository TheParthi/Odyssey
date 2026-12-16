import java.util.*;

class Solution {
    public int solve(String word) {
        String weight = "11222333444555666777888999";
        int count = 0;
        int n = word.length();
        for (int i = 0; i < n; i++) {
            int sum = 0;
            for (int j = i; j < n; j++) {
                sum += weight.charAt(word.charAt(j) - 'a') - '0';
                if (sum % (j - i + 1) == 0) {
                    count++;
                }
            }
        }
        return count;
    }
}
