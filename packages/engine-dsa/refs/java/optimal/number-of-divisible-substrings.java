import java.util.*;

class Solution {
    public int solve(String word) {
        String weight = "11222333444555666777888999";
        int count = 0;
        for (int avg = 1; avg <= 9; avg++) {
            Map<Integer, Integer> seen = new HashMap<>();
            seen.put(0, 1);
            int sum = 0;
            for (int j = 0; j < word.length(); j++) {
                sum += (weight.charAt(word.charAt(j) - 'a') - '0') - avg;
                int c = seen.getOrDefault(sum, 0);
                count += c;
                seen.put(sum, c + 1);
            }
        }
        return count;
    }
}
