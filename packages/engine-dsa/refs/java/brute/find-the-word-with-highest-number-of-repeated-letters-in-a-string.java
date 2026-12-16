import java.util.*;

class Solution {
    public String solve(String s) {
        String[] words = s.split(" ", -1);
        String best = "-1";
        int bestScore = 0;
        for (String word : words) {
            int score = 0;
            for (int a = 0; a < word.length(); a++) {
                if (word.indexOf(word.charAt(a)) == a) {
                    int count = 0;
                    for (int b = 0; b < word.length(); b++) {
                        if (word.charAt(b) == word.charAt(a)) {
                            count++;
                        }
                    }
                    if (count >= 2) {
                        score++;
                    }
                }
            }
            if (score > bestScore) {
                bestScore = score;
                best = word;
            }
        }
        return best;
    }
}
