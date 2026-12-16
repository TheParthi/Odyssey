import java.util.*;

class Solution {
    public int solve(String s, int k) {
        int n = s.length(), answer = 0;
        for (int i = 0; i < n; i++) {
            Map<Character, Integer> count = new HashMap<>();
            for (int j = i; j < n; j++) {
                char ch = s.charAt(j);
                int c = count.merge(ch, 1, Integer::sum);
                if (c >= k) {
                    answer += n - j;
                    break;
                }
            }
        }
        return answer;
    }
}
