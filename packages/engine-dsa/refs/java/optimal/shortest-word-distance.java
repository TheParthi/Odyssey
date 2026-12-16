import java.util.*;

class Solution {
    public int solve(String[] wordsDict, String word1, String word2) {
        int p1 = -1, p2 = -1, best = wordsDict.length;
        for (int i = 0; i < wordsDict.length; i++) {
            if (wordsDict[i].equals(word1)) p1 = i;
            else if (wordsDict[i].equals(word2)) p2 = i;
            if (p1 != -1 && p2 != -1) best = Math.min(best, Math.abs(p1 - p2));
        }
        return best;
    }
}
