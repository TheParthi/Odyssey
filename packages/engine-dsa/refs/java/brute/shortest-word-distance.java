import java.util.*;

class Solution {
    public int solve(String[] wordsDict, String word1, String word2) {
        int best = wordsDict.length;
        for (int i = 0; i < wordsDict.length; i++) {
            if (wordsDict[i].equals(word1)) {
                for (int j = 0; j < wordsDict.length; j++) {
                    if (wordsDict[j].equals(word2)) best = Math.min(best, Math.abs(i - j));
                }
            }
        }
        return best;
    }
}
