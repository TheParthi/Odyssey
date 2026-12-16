import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length(), answer = 0;
        for (int i = 0; i < n; i++) {
            Set<Character> seen = new HashSet<>();
            for (int j = i; j < n; j++) {
                if (seen.contains(s.charAt(j))) break;
                seen.add(s.charAt(j));
                answer++;
            }
        }
        return answer;
    }
}
