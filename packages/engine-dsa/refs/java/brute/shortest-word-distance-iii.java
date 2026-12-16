import java.util.*;

class Solution {
    public int solve(String[] wordsDict, String word1, String word2) {
        int n = wordsDict.length, best = n;
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (i != j && wordsDict[i].equals(word1) && wordsDict[j].equals(word2)) best = Math.min(best, Math.abs(i - j));
        return best;
    }
}
