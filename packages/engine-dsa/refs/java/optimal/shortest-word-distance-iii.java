import java.util.*;

class Solution {
    public int solve(String[] wordsDict, String word1, String word2) {
        boolean same = word1.equals(word2);
        int last1 = -1, last2 = -1, best = wordsDict.length;
        for (int i = 0; i < wordsDict.length; i++) {
            String w = wordsDict[i];
            if (same && w.equals(word1)) {
                if (last1 != -1) best = Math.min(best, i - last1);
                last1 = i;
            } else if (w.equals(word1)) {
                last1 = i;
                if (last2 != -1) best = Math.min(best, i - last2);
            } else if (w.equals(word2)) {
                last2 = i;
                if (last1 != -1) best = Math.min(best, i - last1);
            }
        }
        return best;
    }
}
