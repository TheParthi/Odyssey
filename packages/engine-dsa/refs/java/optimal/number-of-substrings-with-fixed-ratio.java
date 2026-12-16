import java.util.*;

class Solution {
    public int solve(String s, int num1, int num2) {
        Map<Long, Integer> seen = new HashMap<>();
        seen.put(0L, 1);
        long sum = 0;
        int count = 0;
        for (int j = 0; j < s.length(); j++) {
            sum += s.charAt(j) == '0' ? num2 : -num1;
            int c = seen.getOrDefault(sum, 0);
            count += c;
            seen.put(sum, c + 1);
        }
        return count;
    }
}
