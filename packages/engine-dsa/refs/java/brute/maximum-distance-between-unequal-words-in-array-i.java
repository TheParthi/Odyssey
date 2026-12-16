import java.util.*;

class Solution {
    public int solve(String[] words) {
        int best = 0;
        for (int i = 0; i < words.length; i++) {
            for (int j = i + 1; j < words.length; j++) {
                if (!words[i].equals(words[j])) best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
