import java.util.*;

class Solution {
    public String solve(String s) {
        String best = "-1";
        int bestScore = 0;
        for (String word : s.split(" ", -1)) {
            Map<Character, Integer> seen = new HashMap<>();
            int score = 0;
            for (char c : word.toCharArray()) {
                if (seen.merge(c, 1, Integer::sum) == 2) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                best = word;
            }
        }
        return best;
    }
}
