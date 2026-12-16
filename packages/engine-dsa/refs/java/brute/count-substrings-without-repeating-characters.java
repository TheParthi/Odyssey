import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length(), answer = 0;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                String sub = s.substring(i, j + 1);
                Set<Character> letters = new HashSet<>();
                for (int k = 0; k < sub.length(); k++) letters.add(sub.charAt(k));
                if (letters.size() == sub.length()) answer++;
            }
        }
        return answer;
    }
}
